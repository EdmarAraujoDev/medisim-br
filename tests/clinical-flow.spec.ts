import { expect, test } from '@playwright/test';

test.describe('MEDISIM BR — Fluxo clínico completo V1', () => {
  test('carrega prontuário de Roberto Almeida, registra achado e persiste após F5', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    page.on('pageerror', (error) => {
      pageErrors.push(error.message);
    });

    await page.goto('/');

    // 1. Verifica se o prontuário de Roberto Almeida e os sinais vitais carregaram
    await expect(
      page.getByRole('heading', { name: 'MEDISIM BR' }),
    ).toBeVisible();
    await expect(page.getByText('Roberto Almeida').first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/52 anos/)).toBeVisible();
    await expect(page.getByText('MED-2026-0001').first()).toBeVisible();
    await expect(
      page.getByText(/Lesão cutânea avermelhada e descamativa no antebraço direito/),
    ).toBeVisible();
    await expect(page.getByText('128/82')).toBeVisible();

    // Confirma que o sessionId foi salvo no localStorage
    const storedSessionId = await page.evaluate(() =>
      window.localStorage.getItem('medisim_br_active_session_id'),
    );
    expect(storedSessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    // 2. Abre a Ficha de Observação para o Braço direito (via cena 3D ou fallback WebGL2)
    const regionsButton = page.getByRole('button', { name: 'Regiões' });
    if (await regionsButton.isVisible()) {
      await expect(page.locator('canvas')).toBeVisible();
      await regionsButton.click();
      await page.getByRole('menuitem', { name: 'Braço direito' }).click();
    } else {
      await page.getByRole('button', { name: 'Braço direito' }).click();
    }

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Região: Braço direito')).toBeVisible();

    // 3. Preenche e salva o achado clínico
    const uniqueObservation = `Placa eritemato-descamativa bem delimitada verificada em E2E (${Date.now()}).`;
    await dialog
      .getByLabel('Localização *')
      .fill('Antebraço direito, face anterior (terço médio)');
    await dialog.getByLabel('Tamanho *').fill('2,5 cm x 1,8 cm');
    await dialog.getByRole('button', { name: 'Eritematosa' }).click();
    await dialog.getByRole('button', { name: 'Placa ovalada' }).click();
    await dialog.getByRole('button', { name: 'Descamativa' }).click();
    await dialog.getByLabel('Observação Clínica *').fill(uniqueObservation);

    const findingResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/findings') &&
        response.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Salvar Achado' }).click();
    const findingResponse = await findingResponsePromise;
    expect(findingResponse.status()).toBe(201);

    await expect(dialog).toBeHidden();
    await expect(page.getByText(uniqueObservation)).toBeVisible();

    // 4. Recarrega a página (F5) e confirma que o achado continua listado
    await page.reload();

    await expect(page.getByText('Roberto Almeida').first()).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: /Achados Registrados/ }).click();
    await expect(page.getByText(uniqueObservation)).toBeVisible();
    await expect(
      page.getByText('Antebraço direito, face anterior (terço médio)').first(),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
