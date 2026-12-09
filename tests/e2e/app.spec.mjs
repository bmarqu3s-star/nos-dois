import { test, expect } from "@playwright/test";

test.describe("Nós Dois PWA — E2E", () => {
  test("carrega sem erros de console e navega por todas as abas", async ({ page }) => {
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });

    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Nossas noites");

    for (const sec of ["filmes", "rest", "eventos", "agenda", "ajustes", "home"]) {
      await page.locator(`#side [data-act="nav"][data-sec="${sec}"]`).click();
      await expect(page.locator("body")).toHaveAttribute("data-sec", sec);
    }
    expect(errors).toEqual([]);
  });

  test("CRUD de Filme e Série (sub-categoria de Filmes) com persistência no IndexedDB", async ({ page }) => {
    await page.goto("/");
    await page.locator('#side [data-act="nav"][data-sec="filmes"]').click();

    // Cria um filme
    await page.locator('[data-act="add"].desk').click();
    await page.fill("#f_title", "Filme E2E");
    await page.fill("#f_year", "2024");
    await page.fill("#f_director", "Diretor Teste");
    await page.fill("#f_date", "2026-05-10");
    await page.locator('[data-act="save"]').click();

    // Cria uma série como sub-categoria de Filmes
    await page.locator('[data-act="add"].desk').click();
    await page.locator('[data-act="setsub"][data-sub="serie"]').click();
    await expect(page.locator("#modal h2")).toContainText("Nova série");
    await page.fill("#f_title", "Severance E2E");
    await page.fill("#f_seasons", "2");
    await page.fill("#f_progress", "T2 · E05");
    await page.fill("#f_date", "2026-06-01");
    await page.locator('[data-act="save"]').click();

    // Filtra por sub-categoria Séries
    await page.locator('[data-act="chip"][data-st="visto"]').click();
    await page.locator('[data-act="fsub"][data-sub="serie"]').click();
    await expect(page.locator("#list")).toContainText("Severance E2E");
    await expect(page.locator("#list")).toContainText("Série · T2 · E05");
    await expect(page.locator("#list")).not.toContainText("Filme E2E");

    // Recarrega e confirma persistência no IndexedDB
    await page.waitForTimeout(200);
    await page.reload();
    await page.locator('#side [data-act="nav"][data-sec="filmes"]').click();
    await page.locator('[data-act="chip"][data-st="visto"]').click();
    await expect(page.locator("#list")).toContainText("Severance E2E");
    await expect(page.locator("#list")).toContainText("Filme E2E");
  });

  test("Mesa: fallback de cozinha, Sugestões e cobertura de fotos em Ajustes", async ({ page }) => {
    await page.goto("/");
    await page.locator('#side [data-act="nav"][data-sec="rest"]').click();
    await page.locator('[data-act="add"].desk').click();
    await page.fill("#f_title", "Sushi Caldeirão");
    await page.selectOption("#f_cuisine", "Japonesa");
    await page.fill("#f_where", "Batel");
    await page.locator('[data-act="save"]').click();

    await expect(page.locator("#list")).toContainText("Sushi Caldeirão");
    await expect(page.locator("#list .ph-emoji")).toContainText("🍣");

    await page.locator('#side [data-act="nav"][data-sec="ajustes"]').click();
    await expect(page.locator("#sec-imp-osm")).toContainText("Cobertura de fotos:");
  });

  test("Listas temáticas, Roleta, Retrospectiva v2 e exportação .ics em lote da Agenda", async ({ page }) => {
    await page.goto("/");

    // Cria um programa agendado no futuro para testar exportação em lote .ics
    await page.locator('#side [data-act="nav"][data-sec="agenda"]').click();
    await page.locator('[data-act="add"].desk').click();
    await page.fill("#f_title", "Cinema de Sexta");
    await page.fill("#f_date", "2026-12-20");
    await page.locator('[data-act="save"]').click();

    // Testa exportação .ics em lote
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator('[data-act="icsbatch"]').click()
    ]);
    expect(download.suggestedFilename()).toMatch(/^nos-dois-agenda-.*\.ics$/);

    // Alterna Agenda para Calendário
    await page.locator('[data-act="agview"][data-v="cal"]').click();
    await expect(page.locator(".cal")).toBeVisible();

    // Cria Lista temática e adiciona o item
    await page.locator('#side [data-act="nav"][data-sec="home"]').click();
    await page.locator('[data-act="listsopen"]').click();
    await page.fill("#nl_name", "Date night");
    await page.fill("#nl_desc", "Favoritos de sexta");
    await page.locator('[data-act="listcreate"]').click();
    await page.locator('[data-act="listopen"]').first().click();
    await page.fill("#listAddQ", "Cinema");
    await page.locator('[data-act="listadditem"]').first().click();
    await expect(page.locator("#feat")).toContainText("Cinema de Sexta");
    await page.locator('[data-act="featclose"]').first().click();

    // Roleta
    await page.locator('[data-act="roulopen0"]').click();
    await page.locator('[data-act="roulspin"]').click();
    await expect(page.locator(".roul-box.win")).toBeVisible({ timeout: 8000 });
    await page.locator('[data-act="featclose"]').first().click();

    // Retrospectiva v2
    await page.locator('[data-act="retro"]').click();
    await expect(page.locator("#feat h2")).toContainText("Nosso Ano");
    await page.locator('[data-act="featclose"]').first().click();
  });

  test("Importação Letterboxd CSV e layout mobile (390×844) sem overflow", async ({ page }) => {
    await page.goto("/");
    await page.locator('#side [data-act="nav"][data-sec="ajustes"]').click();
    const csv = "Date,Name,Year,Letterboxd URI\n2026-04-01,Parasita,2019,https://boxd.it/hTha\n";
    await page.setInputFiles("#fLB", {
      name: "watched.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv, "utf8")
    });
    await expect(page.locator("#sec-imp .out")).toContainText("Importação concluída");

    // Layout mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    for (const sec of ["home", "filmes", "rest", "agenda"]) {
      await page.locator(`#nav [data-act="nav"][data-sec="${sec}"]`).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }

    // Verifica rodapé sticky no modal mobile
    await page.locator("#fab").click();
    const pos = await page.locator(".sheet .acts").evaluate(el => getComputedStyle(el).position);
    expect(pos).toBe("sticky");
  });

  test("Seletor de temas (5 temas aprovados + Caldeirão) persiste no IndexedDB sem erros", async ({ page }) => {
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });

    await page.goto("/");
    await page.locator('#side [data-act="nav"][data-sec="ajustes"]').click();
    await expect(page.locator("#sec-tema")).toBeVisible();

    for (const id of ["pelicula", "azulejo", "tropicalia", "polaroid", "catedral"]) {
      await page.locator(`#sec-tema [data-act="settheme"][data-theme="${id}"]`).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", id);
    }

    // Recarrega e confirma que o último tema selecionado (catedral) persistiu
    await page.waitForTimeout(200);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "catedral");
    expect(errors).toEqual([]);
  });
});
