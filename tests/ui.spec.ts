import { test, expect } from "@playwright/test";
test("cadastro, persistência offline e configuração", async ({
  page,
  context,
}) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/");
  const btn = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const dialog = page.getByRole("dialog");
  const save = async (name: string) => {
    await dialog.locator("input").first().fill(name);
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
  };
  await btn("Cadastrar meu imóvel").click();
  await save("Meu apê");
  await expect(btn("Meu apê")).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(btn("Meu apê")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(btn("Meu apê")).toBeVisible();
  for (const [k, v] of [
    ["Ambientes", "Varanda"],
    ["Inventário", "Mesa"],
    ["Manutenções", "Limpeza"],
    ["Reformas", "Pintura"],
  ]) {
    await btn("Adicionar").click();
    await dialog.getByRole("button", { name: k, exact: true }).click();
    await save(v);
  }
  await page.reload();
  await expect(page.getByText("Varanda").first()).toBeVisible();
  await btn("Personalizar painel").click();
  await dialog
    .getByRole("combobox", { name: "Visual" })
    .selectOption("Minimalista");
  await dialog.getByText("Módulos e perfis").click();
  await dialog
    .locator(".sort")
    .filter({ hasText: "Inventário" })
    .last()
    .getByLabel("Ocultar")
    .check();
  await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.locator(".hero")).toHaveCount(0);
  await expect(page.locator(".stats")).not.toContainText("Inventário");
  await btn("Pesquisar").click();
  await dialog.locator("input").fill("Mesa");
  await expect(dialog).toContainText("Mesa");
  await btn("Fechar").click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("backup e validação criptografada", async ({ page }) => {
  await page.goto("/");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.locator(".hero")).toBeVisible();
  if (await page.locator(".bottom").isVisible()) await click("Mais");
  await click("Backup");
  await page.getByLabel(/Senha opcional/).fill("teste-de-recuperação");
  const promise = page.waitForEvent("download");
  await click("Exportar criptografado");
  const d = await promise;
  await d.saveAs(test.info().outputPath("teste.homeos"));
  await page
    .getByLabel(/Restaurar ZIP/)
    .setInputFiles(test.info().outputPath("teste.homeos"));
  await expect(page.getByText(/possíveis duplicatas/)).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await click("Mesclar e preservar existentes");
  await expect(page.getByText(/possíveis duplicatas/)).toHaveCount(0);
});
test("QR gerado, leitura por foto e retorno ao registro", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  await page
    .getByRole("button", {
      name: (await page.locator(".bottom").isVisible())
        ? "Mais"
        : "Todos os módulos",
    })
    .click();
  await page.getByRole("button", { name: "Etiquetas" }).click();
  await page
    .getByRole("combobox", { name: "Módulo" })
    .selectOption("Ambientes");
  await page.getByRole("button", { name: "Gerar etiquetas" }).click();
  const label = page.locator("figure").first();
  const name = (await label.locator("figcaption").innerText()).split("\n")[0];
  const src = await label.locator("img").getAttribute("src");
  await page.getByLabel(/Ler QR/).setInputFiles({
    name: "qr.png",
    mimeType: "image/png",
    buffer: Buffer.from(src!.split(",")[1], "base64"),
  });
  await expect(page.getByRole("dialog").locator("input").first()).toHaveValue(
    name,
  );
});
test("atualização sem nova versão preserva o imóvel", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await page.reload();
  await expect(page.locator(".hero")).toContainText("Casa Horizonte");
});
test("estoque, recorrência e documento com foto", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  const dialog = page.getByRole("dialog");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  async function add(k: string, name: string) {
    await click("Adicionar");
    await dialog.getByRole("button", { name: k, exact: true }).click();
    await dialog.locator("input").first().fill(name);
  }
  async function save() {
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }
  await add("Despensa", "Farinha");
  await dialog.getByLabel("Quantidade").fill("2");
  await save();
  await add("Documentos", "Foto da sala");
  await dialog.locator("input[type=file]").setInputFiles("public/160021.webp");
  await expect(dialog.locator("img")).toBeVisible();
  await save();
  await add("Tarefas", "Organizar despensa");
  await dialog.locator("input[type=date]").first().fill("2028-01-12");
  await dialog.getByText("Mais detalhes").click();
  await dialog.getByLabel("Intervalo").fill("7");
  await save();
  await click("Pesquisar");
  await dialog.locator("input").fill("Organizar despensa");
  await dialog.getByText("Organizar despensa").click();
  page.on("dialog", (d) => d.accept());
  await click("Concluir");
  await expect(dialog).toHaveCount(0);
  await click("Pesquisar");
  await dialog.locator("input").fill("Organizar despensa");
  await expect(dialog).toContainText("19/01/2028");
});
test("bloqueio local opcional na reabertura", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Personalizar painel").click();
  await page.getByText("Bloqueio local").click();
  await page.getByLabel("Senha de acesso").fill("chave123");
  await page.getByLabel("Repita a senha").fill("chave123");
  await page.getByRole("button", { name: "Ativar bloqueio" }).click();
  await expect(
    page.getByRole("button", { name: "Desativar bloqueio" }),
  ).toBeVisible();
  await page.reload();
  await page.getByLabel("Senha local").fill("chave123");
  await page.getByRole("button", { name: "Desbloquear" }).click();
  await expect(page.locator(".hero")).toBeVisible();
});
