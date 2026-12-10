import assert from "node:assert/strict";

const BASE_URL = process.env.SOPORTI_BASE_URL || "http://127.0.0.1:8787";

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return null;
  const first = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
  const match = first.match(/soporti_token=[^;]+/);
  return match ? match[0] : null;
}

async function api(path, options = {}, cookie = null) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (cookie) {
    headers.set("Cookie", cookie);
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, data: json };
}

async function loginAs(email, password = "SoporTI2026!") {
  const res = await api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login falló para ${email}: ${JSON.stringify(res.data)}`);
  const setCookie = res.headers.get("set-cookie");
  const cookie = extractCookie(setCookie);
  assert.ok(cookie, `No se recibió cookie HttpOnly para ${email}`);
  return { user: res.data.user, cookie };
}

async function main() {
  const results = [];
  const check = async (id, name, fn) => {
    await fn();
    results.push({ id, name, status: "PASS" });
    console.log(`✅ [${id}] ${name}`);
  };

  await check("API-01", "GET /api/health responde 200 y BD conectada", async () => {
    const res = await api("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.data.status, "ok");
    assert.equal(res.data.database, "connected");
  });

  await check("API-02", "401 sin sesión al consultar /api/tickets", async () => {
    const res = await api("/api/tickets");
    assert.equal(res.status, 401);
  });

  let userSession;
  let techSession;
  let adminSession;

  await check("API-03", "Login exitoso de los 3 roles (usuario, tecnico, admin)", async () => {
    userSession = await loginAs("usuario@unsch.edu.pe");
    techSession = await loginAs("tecnico@unsch.edu.pe");
    adminSession = await loginAs("admin@unsch.edu.pe");
    assert.equal(userSession.user.role, "usuario");
    assert.equal(techSession.user.role, "tecnico");
    assert.equal(adminSession.user.role, "admin");
  });

  await check("API-04", "403 cuando usuario intenta acceder a /api/dashboard/metrics", async () => {
    const res = await api("/api/dashboard/metrics", {}, userSession.cookie);
    assert.equal(res.status, 403);
  });

  let createdCode = "";

  await check("API-05", "Usuario registra un ticket y recibe código TK-XXXX", async () => {
    const res = await api(
      "/api/tickets",
      {
        method: "POST",
        body: JSON.stringify({
          title: "Falla WiFi en Laboratorio 01 - Smoke Test",
          description: "No se obtiene dirección IP en las estaciones del Pabellón H.",
          categoryId: 1,
          locationId: 1,
          locationDetail: "Ciudad Universitaria - Pabellón H - Lab 01",
          priority: "alta",
        }),
      },
      userSession.cookie,
    );
    assert.equal(res.status, 201, JSON.stringify(res.data));
    createdCode = res.data.ticket.code;
    assert.match(createdCode, /^TK-\d{4,}$/);
    assert.equal(res.data.ticket.status, "abierto");
    assert.equal(res.data.ticket.sla.hours, 8);
  });

  await check("API-06", "Técnico se autoasigna el ticket (POST assign-self)", async () => {
    const res = await api(
      `/api/tickets/${createdCode}/assign-self`,
      { method: "POST" },
      techSession.cookie,
    );
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.ticket.assigneeId, techSession.user.id);
  });

  await check("API-07", "Técnico cambia estado a En progreso", async () => {
    const res = await api(
      `/api/tickets/${createdCode}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: "en_progreso" }),
      },
      techSession.cookie,
    );
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.ticket.status, "en_progreso");
  });

  const secretInternalText = "Nota interna OTI: reiniciar switch del rack 2";

  await check("API-08", "Nota interna NO es visible para el usuario final (RN-06)", async () => {
    const addNote = await api(
      `/api/tickets/${createdCode}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ body: secretInternalText, isInternal: true }),
      },
      techSession.cookie,
    );
    assert.equal(addNote.status, 201);

    const asUser = await api(`/api/tickets/${createdCode}`, {}, userSession.cookie);
    assert.equal(asUser.status, 200);
    assert.equal(
      asUser.data.ticket.comments.some((c) => c.body.includes(secretInternalText) || c.isInternal),
      false,
      "El usuario no debe ver notas internas",
    );

    const asTech = await api(`/api/tickets/${createdCode}`, {}, techSession.cookie);
    assert.equal(asTech.status, 200);
    assert.equal(
      asTech.data.ticket.comments.some((c) => c.body === secretInternalText && c.isInternal),
      true,
      "El técnico sí debe ver la nota interna",
    );
  });

  await check("API-09", "Técnico resuelve el ticket con comentario obligatorio (RF-15)", async () => {
    const withoutComment = await api(
      `/api/tickets/${createdCode}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: "resuelto" }),
      },
      techSession.cookie,
    );
    assert.equal(withoutComment.status, 400);

    const withComment = await api(
      `/api/tickets/${createdCode}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status: "resuelto",
          comment: "Se restableció el servicio DHCP y el punto de acceso del Lab 01.",
        }),
      },
      techSession.cookie,
    );
    assert.equal(withComment.status, 200, JSON.stringify(withComment.data));
    assert.equal(withComment.data.ticket.status, "resuelto");
    assert.ok(withComment.data.ticket.resolvedAt);
  });

  await check("API-10", "Búsqueda en Base de Conocimiento devuelve guías relevantes", async () => {
    const res = await api("/api/kb/articles?q=WiFi", {}, userSession.cookie);
    assert.equal(res.status, 200);
    assert.ok(res.data.items.length >= 1, "Debe retornar al menos un artículo para WiFi");
  });

  await check("API-11", "Métricas del Dashboard reflejan el ticket creado y resuelto", async () => {
    const res = await api("/api/dashboard/metrics", {}, adminSession.cookie);
    assert.equal(res.status, 200);
    assert.ok(res.data.metrics.summary.totalTickets >= 1);
    assert.ok(res.data.metrics.summary.resolvedTickets >= 1);
    assert.ok(res.data.metrics.byStatus.some((s) => s.status === "resuelto" && s.count >= 1));
  });

  console.log(`\n🎉 Todas las pruebas de integración API pasaron (${results.length}/${results.length}).`);
}

main().catch((err) => {
  console.error("❌ Error en api-smoke:", err);
  process.exit(1);
});
