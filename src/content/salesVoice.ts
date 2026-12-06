/** Textos do painel "Tom de voz do agente de vendas", em pt, en e es. Só texto: a lógica fica em `src/utils/salesVoice.ts`. */
import type { Locale } from '../hooks/useTranslation';

export interface SalesVoiceContent {
  titleGlobal: string;
  titleProduct: string;
  intro: string;
  introProduct: string;
  placeholder: string;
  counter: string;
  save: string;
  test: string;
  publish: string;
  notePlaceholder: string;
  published: string;
  noPublished: string;
  effective: Record<'product' | 'global' | 'default', string>;
  statusUntested: string;
  statusFailed: string;
  statusReady: string;
  previewTitle: string;
  history: string;
  historyEmpty: string;
  restore: string;
  versionLabel: string;
  saved: string;
  tested: string;
  testFailed: string;
  publishedOk: string;
  restoredOk: string;
  loadError: string;
  hide: string;
  show: string;
}

export const SALES_VOICE_CONTENT: Record<Locale, SalesVoiceContent> = {
  pt: {
    titleGlobal: 'Tom de voz do agente de vendas',
    titleProduct: 'Tom de voz deste produto',
    intro:
      'Como o agente fala com os clientes no WhatsApp. O tom muda só a forma de falar: as regras de venda não mudam. Escreva, salve, teste e publique; o texto só vale depois de publicado.',
    introProduct:
      'Ajuste só para este produto. Se publicar vazio, volta a valer o tom global. Escreva, salve, teste e publique.',
    placeholder: 'Ex.: simpático e direto, trata o cliente por "você", sem gírias e com no máximo um emoji por mensagem.',
    counter: 'caracteres',
    save: 'Salvar rascunho',
    test: 'Testar',
    publish: 'Publicar',
    notePlaceholder: 'Nota da versão (opcional)',
    published: 'Publicado',
    noPublished: 'Nada publicado aqui ainda.',
    effective: { product: 'Vale o ajuste deste produto.', global: 'Vale o tom global.', default: 'Vale o padrão do prompt (formal, cordial e objetivo).' },
    statusUntested: 'Rascunho salvo. Falta testar.',
    statusFailed: 'O teste falhou. Corrija e salve de novo.',
    statusReady: 'Testado e aprovado. Pode publicar.',
    previewTitle: 'Como fica no prompt',
    history: 'Histórico de versões',
    historyEmpty: 'Nenhuma versão publicada ainda.',
    restore: 'Restaurar como rascunho',
    versionLabel: 'Versão',
    saved: 'Rascunho salvo. Agora teste.',
    tested: 'Teste aprovado.',
    testFailed: 'O teste encontrou problemas.',
    publishedOk: 'Tom publicado.',
    restoredOk: 'Versão restaurada como rascunho. Teste antes de publicar.',
    loadError: 'Não foi possível carregar o tom de voz.',
    hide: 'Fechar',
    show: 'Abrir',
  },
  en: {
    titleGlobal: 'Sales agent tone of voice',
    titleProduct: 'Tone of voice for this product',
    intro:
      'How the agent talks to customers on WhatsApp. Tone only changes the way it speaks: the sales rules stay the same. Write, save, test and publish; the text only applies once published.',
    introProduct: 'Adjustment for this product only. Publishing it empty goes back to the global tone. Write, save, test and publish.',
    placeholder: 'E.g.: friendly and direct, addresses the customer informally, no slang, at most one emoji per message.',
    counter: 'characters',
    save: 'Save draft',
    test: 'Test',
    publish: 'Publish',
    notePlaceholder: 'Version note (optional)',
    published: 'Published',
    noPublished: 'Nothing published here yet.',
    effective: { product: 'This product’s adjustment applies.', global: 'The global tone applies.', default: 'The prompt default applies (formal, courteous and objective).' },
    statusUntested: 'Draft saved. Needs testing.',
    statusFailed: 'The test failed. Fix it and save again.',
    statusReady: 'Tested and approved. Ready to publish.',
    previewTitle: 'How it looks in the prompt',
    history: 'Version history',
    historyEmpty: 'No version published yet.',
    restore: 'Restore as draft',
    versionLabel: 'Version',
    saved: 'Draft saved. Now test it.',
    tested: 'Test passed.',
    testFailed: 'The test found problems.',
    publishedOk: 'Tone published.',
    restoredOk: 'Version restored as a draft. Test before publishing.',
    loadError: 'Could not load the tone of voice.',
    hide: 'Close',
    show: 'Open',
  },
  es: {
    titleGlobal: 'Tono de voz del agente de ventas',
    titleProduct: 'Tono de voz de este producto',
    intro:
      'Cómo habla el agente con los clientes por WhatsApp. El tono solo cambia la forma de hablar: las reglas de venta no cambian. Escribe, guarda, prueba y publica; el texto solo vale una vez publicado.',
    introProduct: 'Ajuste solo para este producto. Si lo publicas vacío, vuelve a valer el tono global. Escribe, guarda, prueba y publica.',
    placeholder: 'Ej.: simpático y directo, trata al cliente de tú, sin jerga y con un emoji como máximo por mensaje.',
    counter: 'caracteres',
    save: 'Guardar borrador',
    test: 'Probar',
    publish: 'Publicar',
    notePlaceholder: 'Nota de la versión (opcional)',
    published: 'Publicado',
    noPublished: 'Aún no hay nada publicado aquí.',
    effective: { product: 'Vale el ajuste de este producto.', global: 'Vale el tono global.', default: 'Vale el estándar del prompt (formal, cordial y objetivo).' },
    statusUntested: 'Borrador guardado. Falta probar.',
    statusFailed: 'La prueba falló. Corrige y guarda de nuevo.',
    statusReady: 'Probado y aprobado. Puedes publicar.',
    previewTitle: 'Cómo queda en el prompt',
    history: 'Historial de versiones',
    historyEmpty: 'Aún no hay versiones publicadas.',
    restore: 'Restaurar como borrador',
    versionLabel: 'Versión',
    saved: 'Borrador guardado. Ahora pruébalo.',
    tested: 'Prueba aprobada.',
    testFailed: 'La prueba encontró problemas.',
    publishedOk: 'Tono publicado.',
    restoredOk: 'Versión restaurada como borrador. Pruébala antes de publicar.',
    loadError: 'No se pudo cargar el tono de voz.',
    hide: 'Cerrar',
    show: 'Abrir',
  },
};
