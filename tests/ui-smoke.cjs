const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");

const root = path.resolve(__dirname, "..");
const port = 5197;
const url = `http://127.0.0.1:${port}`;

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error("Vite test server did not start");
}

async function assertText(locator, text, message) {
  await locator.waitFor({ state: "visible", timeout: 5000 });
  const content = await locator.innerText();
  if (!content.includes(text)) throw new Error(message);
}

(async () => {
  const viteCli = path.join(root, "node_modules", "vite", "bin", "vite.js");
  const server = spawn(process.execPath, [viteCli, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd: root,
    stdio: "ignore"
  });
  let browser;

  try {
    await waitForServer();
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await assertText(page.locator(".assistant-header"), "Histórico fictício", "App should open in local demo mode by default");
    await assertText(page.locator(".demo-badge"), "Demonstração · Dados fictícios", "Fictional-data badge is missing");
    await assertText(page.locator(".overview-heading"), "Dois anos, com clareza", "Expected a two-year financial overview");
    await assertText(page.locator(".plaid-panel"), "Consultar Plaid Sandbox", "Plaid Sandbox API panel did not render");
    await assertText(page.locator(".balance-grid"), "EUR", "EUR account was omitted from the available-balance summary");
    await assertText(page.locator(".balance-grid"), "Não informado", "Missing EUR available balance should not be inferred");
    await assertText(page.locator(".flow-panel"), "Entradas e saídas por mês", "Monthly cash-flow panel did not render");
    await assertText(page.locator(".insights-section"), "Indicadores do assistente", "Analytics dashboard did not render");
    await assertText(page.locator(".insights-section"), "Gastos por categoria", "Category chart card is missing");
    await assertText(page.locator(".insights-section"), "Gastos por moeda", "Currency donut card is missing");
    const suggestionGroups = await page.locator(".suggestion-group").count();
    if (suggestionGroups < 2) throw new Error("Suggestions should be grouped by category");
    if (await page.locator(".flow-linechart").count() !== 1) {
      throw new Error("Expected the line chart to render by default");
    }
    await page.locator(".chart-type-btn", { hasText: "Barras" }).click();
    if (await page.locator(".flow-col").count() !== 12) {
      throw new Error("Expected 12 monthly columns in the cash-flow bar chart");
    }
    await page.locator(".chart-type-btn", { hasText: "Linhas" }).click();

    await page.getByRole("tab", { name: "Contas" }).click();
    await assertText(page.locator(".tab-panel"), "Limite disponível", "Credit-card available limit is not shown");
    await page.getByRole("tab", { name: "Análise" }).click();
    await assertText(page.locator(".tab-panel"), "Maiores categorias de consumo", "Category analysis tab did not render");
    await page.getByRole("tab", { name: "Extrato" }).click();
    await assertText(page.locator(".transaction-list"), "Mercado do Bairro", "Local transaction data did not render");
    await assertText(page.locator(".activity-title"), "504 movimentações", "Expected the full two-year dataset");
    const dataSource = page.getByLabel("Fonte dos dados do assistente");
    await dataSource.selectOption("plaid");
    await assertText(page.locator(".assistant-header"), "Plaid Sandbox (API)", "Plaid chat mode was not selected");
    await assertText(page.locator(".quick-prompts"), "transporte nos últimos 12 meses", "Plaid-specific questions were not shown");
    await assertText(page.locator(".quick-prompts"), "padrões de gasto", "Plaid spending-pattern question is missing");
    await dataSource.selectOption("demo");
    await page.locator(".theme-dot.dark").click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await page.locator(".theme-dot.light").click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");

    await page.locator(".prompt-chip").filter({ hasText: "Quanto gastei com alimentação?" }).click();
    await page.getByText("Gastos em Alimentação", { exact: false }).waitFor({ state: "visible", timeout: 5000 });
    await assertText(page.locator(".chat-message.assistant").last(), "Gastos em Alimentação", "Category analysis did not answer");
    await assertText(page.locator(".chat-message.assistant").last(), "registros confirmados analisados", "Numeric answer omitted analyzed record count");
    const copyButton = page.locator(".chat-message.assistant .message-action").filter({ hasText: "Copiar" });
    if (await copyButton.count() === 0) throw new Error("Copy-answer button is missing on assistant replies");
    await assertText(page.locator(".chat-message.assistant .message-content time").last(), "Histórico fictício", "Reply metadata should show the data source");

    await page.getByLabel("Filtrar por mês").selectOption("2026-03");
    await assertText(page.locator(".activity-title"), "21 de 504", "Month filter did not reduce the statement");
    await page.getByLabel("Filtrar por situação").selectOption("pending");
    await assertText(page.locator(".activity-title"), "0 de 504", "Pending filter should be empty in March");
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await page.getByLabel("Filtrar por situação").selectOption("pending");
    await assertText(page.locator(".activity-title"), "3 de 504", "Expected exactly three pending records");
    await assertText(page.locator(".transaction-list"), "Pendente", "Pending transactions were not visibly marked");

    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await page.getByLabel("Filtrar por categoria").selectOption("Alimentação");
    await page.getByLabel("Filtrar por moeda").selectOption("EUR");
    await assertText(page.locator(".activity-title"), "18 de 504", "Category and currency filters did not combine");
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await page.getByLabel("Filtrar por mês").selectOption("2025-03");
    await assertText(page.locator(".activity-title"), "21 de 504", "The 2025 month filter did not reduce the statement");

    await page.locator(".prompt-chip").filter({ hasText: "Mostrar minhas contas" }).click();
    await page.waitForFunction(() => document.body.innerText.includes("Posição das contas em 31/12/2026"));
    await page.locator(".assistant-header .button-quiet").filter({ hasText: "Nova conversa" }).click();
    await assertText(page.locator(".chat-thread"), "Olá! Sou o assistente MatriX", "New conversation did not reset the chat");

    const historyCount = await page.locator(".history-item").count();
    if (historyCount < 2) throw new Error("Conversation history was not saved");
    await page.locator(".history-item").nth(1).click();
    await page.waitForFunction(() => {
      const saved = JSON.parse(localStorage.getItem("matrix-bank-chat-history-v1") || "[]");
      return saved.length >= 2;
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "networkidle" });
    const badge = await page.locator(".demo-badge").boundingBox();
    const suggestionsBounds = await page.locator(".suggestions-panel").boundingBox();
    if (!badge || !suggestionsBounds || badge.x < 0 || badge.x + badge.width > 390 || suggestionsBounds.x < 0 || suggestionsBounds.x + suggestionsBounds.width > 390) {
      throw new Error("Mobile layout overflows the viewport");
    }
    await page.locator(".mobile-history summary").click();
    const mobileHistoryCount = await page.locator(".mobile-history-list .history-item").count();
    if (mobileHistoryCount < 2) {
      const savedCount = await page.evaluate(() => JSON.parse(localStorage.getItem("matrix-bank-chat-history-v1") || "[]").length);
      throw new Error(`Mobile conversation history is unavailable (${mobileHistoryCount} items; ${savedCount} persisted)`);
    }

    page.once("dialog", (dialog) => dialog.accept());
    await page.locator(".assistant-header .button-danger").click();
    await assertText(page.locator(".chat-thread"), "Olá! Sou o assistente MatriX", "Clear history did not reset the chat");
    await page.waitForFunction(() => {
      const saved = JSON.parse(localStorage.getItem("matrix-bank-chat-history-v1") || "[]");
      return saved.length === 1 && saved[0].messages.length === 1;
    });

    if (errors.length) throw new Error(`Browser errors: ${errors.join(" | ")}`);
    console.log("Desktop and mobile UI smoke test passed");
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
