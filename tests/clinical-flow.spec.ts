import { expect, test } from '@playwright/test';

test.describe('MEDISIM BR — Fluxo clínico completo', () => {
  test('iniciar sessão -> conversar -> examinar lesão -> solicitar exame -> medicar/intervir -> diagnosticar -> encerrar -> relatório', async ({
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

    // 1. Login como estudante demo, abrir Central de Plantão e iniciar caso do Roberto Almeida
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);

    await page.getByRole('button', { name: 'Entrar como Estudante' }).click();
    await expect(page).toHaveURL(/\/plantao/, { timeout: 15_000 });
    await expect(page.getByText('Mariana Costa')).toBeVisible();
    await expect(page.getByText('Carlos Eduardo Silva')).toBeVisible();

    await page
      .locator('article', { hasText: 'Roberto Almeida' })
      .getByRole('button', { name: 'Abrir Briefing' })
      .click();
    const briefingDialog = page.getByRole('dialog');
    await expect(briefingDialog).toBeVisible();

    const createSessionPromise = page.waitForResponse(
      (res) => res.url().includes('/sessions') && res.request().method() === 'POST',
    );
    await briefingDialog
      .getByRole('button', { name: 'Iniciar Atendimento 3D' })
      .click();
    expect((await createSessionPromise).status()).toBe(201);
    await expect(page).toHaveURL(/\/simulador\/[0-9a-f-]+/i, {
      timeout: 15_000,
    });

    await expect(
      page.getByRole('heading', { name: 'MEDISIM BR' }),
    ).toBeVisible();
    await expect(page.getByText('Roberto Almeida').first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/52 anos/).first()).toBeVisible();
    await expect(page.getByText('MED-2026-0001').first()).toBeVisible();
    await expect(page.getByText('128/82').or(page.getByText('136/82'))).toBeVisible();

    // Abre o Fichário (Prontuário) para conferir abas coloridas e queixa principal
    await page.getByRole('button', { name: 'Prontuário' }).click();
    const recordDialog = page.getByRole('dialog', {
      name: 'Fichário do prontuário do paciente',
    });
    await expect(recordDialog).toBeVisible();
    await expect(
      recordDialog.getByText(/lesão avermelhada no antebraço direito/i),
    ).toBeVisible();
    await recordDialog
      .getByRole('button', { name: 'Fechar prontuário' })
      .click();

    // 2. Conversar com o paciente virtual (2 perguntas) e verificar sintomas relatados
    await page.getByRole('button', { name: 'Conversar' }).click();
    const chatPanel = page.getByRole('complementary', {
      name: 'Conversar com o paciente virtual',
    });
    await expect(chatPanel).toBeVisible();

    const firstQuestionPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/questions') && res.request().method() === 'POST',
    );
    await chatPanel
      .getByRole('button', { name: 'Quando a lesão começou?' })
      .click();
    expect((await firstQuestionPromise).status()).toBe(201);

    const secondQuestionPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/questions') && res.request().method() === 'POST',
    );
    await chatPanel
      .getByRole('button', { name: 'Sente coceira, dor ou febre?' })
      .click();
    expect((await secondQuestionPromise).status()).toBe(201);

    const thirdQuestionPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/questions') && res.request().method() === 'POST',
    );
    await chatPanel
      .getByRole('button', { name: 'Sente tontura ou cansaço?' })
      .click();
    expect((await thirdQuestionPromise).status()).toBe(201);

    await expect(chatPanel.getByText('Relatado').first()).toBeVisible();
    await chatPanel
      .getByRole('button', { name: 'Fechar conversa com o paciente' })
      .click();

    // 3. Examinar lesão no Braço direito, salvar achado e confirmar persistência após F5
    const regionsButton = page.getByRole('button', { name: 'Regiões' });
    if (await regionsButton.isVisible()) {
      await expect(
        page
          .getByRole('main', { name: 'Cena clínica 3D interativa' })
          .locator('canvas'),
      ).toBeVisible();
      await expect(
        page.getByLabel('Traçado visual de ECG Derivação II'),
      ).toBeVisible();
      await regionsButton.click();
      await page.getByRole('menuitem', { name: 'Braço direito' }).click();
    } else {
      await page.getByRole('button', { name: 'Braço direito' }).click();
    }

    const findingDialog = page.getByRole('dialog');
    await expect(findingDialog).toBeVisible();
    await expect(findingDialog.getByText('Região: Braço direito')).toBeVisible();

    const uniqueObservation = `Placa eritemato-descamativa bem delimitada verificada em E2E (${Date.now()}).`;
    await findingDialog
      .getByLabel('Localização *')
      .fill('Antebraço direito, face anterior (terço médio)');
    await findingDialog.getByLabel('Tamanho *').fill('2,5 cm x 1,8 cm');
    await findingDialog.getByRole('button', { name: 'Eritematosa' }).click();
    await findingDialog.getByRole('button', { name: 'Placa ovalada' }).click();
    await findingDialog.getByRole('button', { name: 'Descamativa' }).click();
    await findingDialog
      .getByLabel('Observação Clínica *')
      .fill(uniqueObservation);

    const findingResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/findings') && res.request().method() === 'POST',
    );
    await findingDialog.getByRole('button', { name: 'Salvar Achado' }).click();
    expect((await findingResponsePromise).status()).toBe(201);
    await expect(findingDialog).toBeHidden();

    // Alterna aparelho de monitoramento (Oxímetro) para validar persistência após F5
    await page.getByRole('button', { name: 'Monitoramento' }).click();
    const monitoringDialog = page.getByRole('dialog', {
      name: 'Monitoramento e acessórios 3D',
    });
    const eqResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/equipments/') &&
        res.url().includes('/use') &&
        res.request().method() === 'POST',
    );
    await monitoringDialog
      .getByRole('button', { name: /Oxímetro de Pulso Digital/ })
      .click();
    expect((await eqResponsePromise).status()).toBe(201);
    await expect(
      monitoringDialog.getByRole('button', {
        name: /Oxímetro de Pulso Digital.*Ativo/,
      }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Monitoramento' }).click();

    // Recarrega (F5) para validar persistência de sessão, aparelhos, conversa e achado
    await page.reload();
    await expect(page.getByText('Roberto Almeida').first()).toBeVisible({
      timeout: 15_000,
    });

    await page.getByRole('button', { name: 'Monitoramento' }).click();
    await expect(
      page
        .getByRole('dialog', { name: 'Monitoramento e acessórios 3D' })
        .getByRole('button', { name: /Oxímetro de Pulso Digital.*Ativo/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Monitoramento' }).click();

    await page.getByRole('button', { name: 'Prontuário' }).click();
    const reloadedRecord = page.getByRole('dialog', {
      name: 'Fichário do prontuário do paciente',
    });
    await reloadedRecord.getByRole('button', { name: /Achados/ }).click();
    await expect(reloadedRecord.getByText(uniqueObservation)).toBeVisible();
    await reloadedRecord
      .getByRole('button', { name: 'Fechar prontuário' })
      .click();

    // 4. Solicitar exame laboratorial (Hemograma Completo) e validar resultado no cartão flutuante
    await page.getByRole('button', { name: 'Solicitar exames' }).click();
    await page
      .getByRole('dialog', { name: 'Opções de exames' })
      .getByRole('button', { name: 'Solicitar exames' })
      .click();
    const examCatalogDialog = page.getByRole('dialog');
    await expect(
      examCatalogDialog.getByText('Catálogo de Exames Complementares'),
    ).toBeVisible();

    const examResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/examinations') &&
        res.request().method() === 'POST',
    );
    await examCatalogDialog
      .locator('li', { hasText: 'Hemograma Completo' })
      .getByRole('button', { name: 'Solicitar' })
      .click();
    expect((await examResponsePromise).status()).toBe(201);
    await expect(
      examCatalogDialog.getByText('Já solicitado').first(),
    ).toBeVisible();
    await examCatalogDialog
      .getByRole('button', { name: 'Fechar catálogo de exames' })
      .click();

    const floatingExams = page.getByRole('region', {
      name: 'Cartão flutuante de exames',
    });
    await expect(floatingExams.getByText('12,4')).toBeVisible({
      timeout: 10_000,
    });
    await expect(floatingExams.getByText('g/dL').first()).toBeVisible();

    // 5. Administrar medicação segura e executar intervenção segura
    await page.getByRole('button', { name: 'Medicação' }).click();
    const medDialog = page.getByRole('dialog');
    const medPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/medications') && res.request().method() === 'POST',
    );
    await medDialog
      .locator('li', { hasText: 'Emoliente Dermatológico Neutro' })
      .getByRole('button', { name: 'Administrar' })
      .click();
    expect((await medPromise).status()).toBe(201);
    await medDialog
      .getByRole('button', { name: 'Fechar modal de medicação' })
      .click();

    await page.getByRole('button', { name: 'Intervenção' }).click();
    const intDialog = page.getByRole('dialog');
    const intPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/interventions') &&
        res.request().method() === 'POST',
    );
    await intDialog
      .locator('li', { hasText: 'Compressa fria local não oclusiva' })
      .getByRole('button', { name: 'Executar' })
      .click();
    expect((await intPromise).status()).toBe(201);
    await intDialog
      .getByRole('button', { name: 'Fechar modal de intervenções' })
      .click();

    // 6. Diagnosticar e Encerrar atendimento
    await page.getByRole('button', { name: 'Diagnóstico / Alta' }).click();
    const diagDialog = page.getByRole('dialog');
    await diagDialog
      .getByLabel('Hipótese Diagnóstica Principal *')
      .fill('Dermatite actínica em placa no antebraço direito');
    await diagDialog
      .getByLabel('Diagnósticos Diferenciais (separados por vírgula)')
      .fill('Ceratose actínica, Psoríase em placa');
    await diagDialog
      .getByLabel('Justificativa Clínica *')
      .fill(
        'Placa eritemato-descamativa localizada após exposição solar crônica com sinais vitais estáveis.',
      );
    await diagDialog.getByRole('button', { name: 'Encaminhar' }).click();
    await diagDialog
      .getByLabel('Conduta e Orientações Finais *')
      .fill(
        'Encaminhar à dermatologia ambulatorial para dermatoscopia e orientar fotoproteção diária.',
      );

    const diagnosisPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/diagnosis') && res.request().method() === 'POST',
    );
    const dischargePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/discharge') && res.request().method() === 'POST',
    );
    await diagDialog
      .getByRole('button', { name: 'Concluir Atendimento e Gerar Relatório' })
      .click();
    expect((await diagnosisPromise).status()).toBe(201);
    expect((await dischargePromise).status()).toBe(201);

    // 7. Verificar Relatório Final de Avaliação
    const reportDialog = page.getByRole('dialog');
    await expect(
      reportDialog.getByText('Relatório Final e Avaliação Clínica'),
    ).toBeVisible();
    await expect(reportDialog.getByText('100 / 100 pontos (100%)')).toBeVisible();
    await expect(
      reportDialog.getByText('Tabela de Pontuações por Competência'),
    ).toBeVisible();
    await expect(
      reportDialog.getByText('Principais Aprendizados do Caso'),
    ).toBeVisible();

    // 8. Validar troca de paciente Masculino -> Feminino (Mariana Costa)
    await page.goto('/plantao');
    await expect(page.getByText('Mariana Costa')).toBeVisible();
    await page
      .locator('article')
      .filter({ hasText: 'Mariana Costa' })
      .getByRole('button', { name: /Abrir Briefing/i })
      .click();
    await page
      .getByRole('button', { name: 'Iniciar Atendimento 3D' })
      .click();

    await page.waitForURL(/\/simulador\/.+/, { timeout: 15_000 });
    await expect(page.getByText('Mariana Costa').first()).toBeVisible();
    await expect(page.getByText('88%').first()).toBeVisible();
    await expect(page.locator('canvas').first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
