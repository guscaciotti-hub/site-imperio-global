/* =====================================================================
   IMPÉRIO GLOBAL — Gerador estático de páginas (i18n)
   ---------------------------------------------------------------------
   PORQUÊ: o site é trilingue (PT/EN/FR) com 8 páginas cada = 24 ficheiros
   HTML. Para manter tudo consistente e editável a partir de UMA fonte,
   os textos vivem no objeto STRINGS abaixo e este script gera HTML
   ESTÁTICO puro (sem runtime, sem framework) para a raiz (PT), /en e /fr.

   COMO USAR:  node build.mjs
   O resultado são ficheiros .html estáticos, portáveis em qualquer host.
   Para editar textos, altere STRINGS e volte a correr o script.
   ===================================================================== */
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const ROOT = new URL('.', import.meta.url).pathname;
const ASSET_V = 'v=20261012a';  // muda quando uma imagem é reeditada (força recarregamento)
const BASE = 'https://www.imperioglobal.eu'; // TODO: confirmar domínio final
const LANGS = ['pt', 'en', 'fr'];
const OG_LOCALE = { pt: 'pt_PT', en: 'en_GB', fr: 'fr_BE' };

// Nome do ficheiro por página (igual nos 3 idiomas → o seletor só troca o prefixo)
const FILE = {
  index: '', sobre: 'sobre.html', servicos: 'servicos.html', areas: 'areas.html',
  blog: 'blog/', recrutamento: 'recrutamento.html', contacto: 'contacto.html',
  privacidade: 'privacidade.html',
  canaldenuncias: 'canal-denuncias.html', codigoetica: 'codigo-etica.html',
  cookies: 'cookies.html', termos: 'termos.html',
  e404: '404.html',
};
const PAGES = Object.keys(FILE);

// Caminho absoluto a partir da raiz do site — usado para SEO (canonical/hreflang/OG).
const pathFor = (lang, page) => {
  const pre = lang === 'pt' ? '' : `/${lang}`;
  if (page === 'index') return pre + '/';
  return `${pre}/${FILE[page]}`;
};

// Prefixo relativo para assets (css/js/imagens) conforme a profundidade do idioma.
// PT está na raiz (''); EN/FR estão um nível abaixo ('../'). Torna o site portável
// em qualquer base (raiz de domínio, subpasta do GitHub Pages, etc.).
const upFor = (lang) => (lang === 'pt' ? '' : '../');

// Ligação interna RELATIVA com prefixo "up" explícito (nº de ../ até à raiz do site).
// Permite páginas em subpastas mais profundas (ex.: /blog/, /en/blog/).
const relLinkUp = (up, toLang, page) => {
  const toDir = toLang === 'pt' ? '' : `${toLang}/`;
  const file = page === 'index' ? '' : FILE[page];
  const r = up + toDir + file;
  return r === '' ? './' : r;
};
// Ligação interna RELATIVA entre páginas de profundidade padrão (preserva a página ao trocar de idioma).
const relLink = (fromLang, toLang, page) => relLinkUp(upFor(fromLang), toLang, page);
// Prefixo "up" para uma página (considera idioma + se está numa subpasta como /blog/).
const upForPage = (lang, page) => upFor(lang) + (page === 'blog' ? '../' : '');

/* -------------------------------------------------- Ícones de linha (SVG) */
const ICON = {
  build: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="10" r="4"/><circle cx="10" cy="38" r="4"/><circle cx="38" cy="38" r="4"/><path d="M24 14v10m0 0-11 11m11-11 11 11"/></svg>',
  expand: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 24h28"/><path d="M26 16l8 8-8 8"/><path d="M40 12v24"/></svg>',
  maint: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M31 9a8 8 0 0 0-10 10L9 31a3 3 0 0 0 0 4l4 4a3 3 0 0 0 4 0l12-12a8 8 0 0 0 10-10l-6 6-4-4 6-6z"/></svg>',
  fiber: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40c0-12 8-20 20-20"/><path d="M40 8c0 12-8 20-20 20"/><circle cx="8" cy="40" r="2.5"/><circle cx="40" cy="8" r="2.5"/><circle cx="24" cy="24" r="2.5"/></svg>',
  repair: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v8m0 20v8M6 24h8m20 0h8"/><circle cx="24" cy="24" r="8"/></svg>',
  copper: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10v12a14 14 0 0 0 28 0V10"/><path d="M6 10h8M34 10h8"/></svg>',
  wa: '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 3C9 3 3.5 8.5 3.5 15.5c0 2.3.6 4.4 1.7 6.3L3 29l7.4-2.1c1.8 1 3.8 1.5 5.9 1.5 7 0 12.5-5.5 12.5-12.5S23 3 16 3zm0 22.8c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4.4 1.2 1.2-4.3-.3-.4a10 10 0 0 1-1.6-5.4c0-5.6 4.6-10.2 10.2-10.2s10.2 4.6 10.2 10.2S21.6 25.8 16 25.8zm5.7-7.6c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8.3 8.3 0 0 1-4.1-3.6c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5s-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.3 5.2 4.6 1.9.8 2.7.9 3.6.8.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  globe: '<svg viewBox="0 0 200 150" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".8"><ellipse cx="100" cy="75" rx="70" ry="55"/><path d="M30 75h140M100 20v110M45 45c30 20 80 20 110 0M45 105c30-20 80-20 110 0"/><circle cx="100" cy="75" r="5" fill="currentColor" stroke="none"/></svg>',
  survey: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="7" width="24" height="34" rx="2"/><path d="M19 7v-1h10v1"/><path d="M18 19h12M18 26h12M18 33h8"/></svg>',
  aerial: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v36"/><path d="M13 13l11-4 11 4"/><path d="M11 22l13-5 13 5"/><path d="M18 42h12"/></svg>',
  underground: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15h38"/><path d="M14 15v6a4 4 0 0 0 4 4h12a4 4 0 0 1 4 4v6"/><circle cx="14" cy="12" r="2"/><circle cx="34" cy="38" r="2"/><path d="M5 30h38" opacity=".45"/></svg>',
  quality: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5l16 6v10c0 10-7 17-16 21-9-4-16-11-16-21V11z"/><path d="M17 24l5 5 9-11"/></svg>',
  activate: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v15"/><path d="M15 15a13 13 0 1 0 18 0"/></svg>',
  monitor: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="9" width="36" height="25" rx="2"/><path d="M12 24l6-6 5 7 5-8 4 5"/><path d="M18 41h12M24 34v7"/></svg>',
  warehouse: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21 24 9l18 12"/><path d="M9 21v19h30V21"/><rect x="18" y="28" width="12" height="12"/></svg>',
};

// Bandeiras (SVG) — Portugal e Bélgica
const FLAGS = {
  pt: '<img src="{up}assets/img/bandeira-pt.png" alt="Portugal" loading="lazy">',
  be: '<svg viewBox="0 0 600 400" role="img" aria-label="Bélgica"><rect width="200" height="400" fill="#000"/><rect x="200" width="200" height="400" fill="#fae042"/><rect x="400" width="200" height="400" fill="#ed2939"/></svg>',
};

/* =====================================================================
   CONTEÚDO (fonte única). PT-PT é o idioma de referência e validado.
   EN/FR são tradução profissional — TODO: revisão nativa antes de publicar.
   ===================================================================== */
const STRINGS = {
  pt: {
    htmlLang: 'pt',
    nav: { index:'Início', sobre:'Sobre', servicos:'Serviços', areas:'Áreas de Atuação', blog:'Blog', recrutamento:'Recrutamento', contacto:'Contacto' },
    skip: 'Saltar para o conteúdo',
    tagline: 'Construção, expansão e manutenção de infraestruturas de telecomunicações em Portugal e na Bélgica.',
    footer: {
      nav:'Navegação', empresa:'Empresa', contacto:'Contacto',
      privacidade:'Política de Privacidade', rights:'Todos os direitos reservados.',
      gov:'Políticas da Empresa', cookies:'Política de Cookies', termos:'Termos e Condições',
      codigoetica:'Código de Ética e Conduta', canaldenuncias:'Canal de Denúncias',
    },
    cookies: {
      text:'Utilizamos cookies para melhorar a sua experiência e analisar o tráfego. Os cookies de análise só são carregados após o seu consentimento.',
      accept:'Aceitar', reject:'Recusar', more:'Saber mais',
    },
    cta: { title:'Quer saber mais?', text:'Fale connosco e descubra como podemos apoiar o crescimento do seu negócio!', btn:'Contacte-nos' },
    pages: {
      index: {
        title:'Império Global — Infraestruturas de telecomunicações · Portugal e Bélgica',
        desc:'A Império Global constrói, expande e mantém infraestruturas de telecomunicações em Portugal e na Bélgica, ao serviço de operadores, empresas privadas e entidades públicas.',
        heroTitle:'Desenvolvemos infraestruturas que ligam pessoas, empresas e comunidades.',
        heroSub:'Com inovação, rigor e compromisso.',
        ctaPrimary:'Fale connosco', ctaSecondary:'Os nossos serviços',
        heroStats:[ { v:'9', l:'anos de operação' }, { v:'50+', l:'profissionais especializados' }, { v:'2', l:'países de operação' } ],
        trust:'Parceiro de operadores de referência.',
        servEyebrow:'O que fazemos', servTitle:'Infraestruturas que suportam as redes de acesso',
        serv:[
          { i:'build', t:'Construção de redes', d:'Implementação de raiz de infraestruturas de acesso, com rigor de execução e conformidade técnica.' },
          { i:'expand', t:'Expansão de traçados', d:'Ampliação e prolongamento de redes existentes para acompanhar o crescimento da procura.' },
          { i:'maint', t:'Manutenção e reparação de avarias', d:'Manutenção preventiva e corretiva que assegura a fiabilidade, disponibilidade e desempenho das redes.' },
          { i:'fiber', t:'Fibra ótica e cobre', d:'Instalação e ligação de cabos de fibra ótica e de cobre, do troço principal ao ponto de acesso.' },
        ],
        servAll:'Ver todos os serviços',
        whyEyebrow:'Porquê a Império Global', whyTitle:'Solidez técnica em cada etapa',
        pillars:[
          { i:'quality', t:'Rigor de execução', d:'Processos técnicos rigorosos, do planeamento à entrega, com foco na conformidade.' },
          { i:'monitor', t:'Fiabilidade', d:'Infraestruturas que asseguram a fiabilidade, disponibilidade e desempenho das redes.' },
          { i:'repair', t:'Capacidade de resposta', d:'Equipas e viaturas prontas para intervir e reduzir o tempo de indisponibilidade.' },
          { i:'globe', t:'Visão de escala', d:'Operação em dois países e capacidade para acompanhar projetos de grande dimensão.' },
        ],
        stats:[ { n:50, pre:'+', l:'Colaboradores' }, { n:2, pre:'', l:'Países de operação' }, { n:20, pre:'', l:'Viaturas de intervenção' } ],
      },
      sobre: {
        title:'Sobre — Império Global', desc:'Especialistas na construção, expansão e manutenção de infraestruturas de telecomunicações, com operação em Portugal e na Bélgica.',
        h1:'Sobre a Império Global', eyebrow:'Quem somos',
        heroSub:'Especialistas na construção, instalação, manutenção e certificação de infraestruturas e redes de telecomunicações.',
        heroCta:'Fale connosco',
        intro:'Fundada em 2017, a Império Global Telecomunicações é uma empresa portuguesa especializada na construção, instalação, manutenção e certificação de infraestruturas e redes de telecomunicações. Com uma equipa experiente e um forte compromisso com a qualidade, a inovação e a segurança, desenvolvemos soluções fiáveis e eficientes, adaptadas às necessidades de cada projeto.',
        missaoT:'A Nossa Missão',
        missao:'A nossa missão é desenvolver soluções de telecomunicações que garantam ligações fiáveis, seguras e eficientes, contribuindo para a evolução das infraestruturas de comunicação. Atuamos com rigor, inovação e compromisso, criando valor para os nossos clientes e parceiros em cada projeto.',
        visaoT:'A Nossa Visão',
        visao:'Ser uma referência nacional e internacional na execução de infraestruturas técnicas, distinguindo-nos pela inovação, excelência operacional e confiança dos nossos clientes, contribuindo para um futuro mais conectado e sustentável.',
        valoresT:'Os Nossos Valores',
        valores:[
          { t:'Orientação para o Cliente', d:'Colocamos os nossos clientes no centro de tudo o que fazemos, desenvolvendo soluções à medida das suas necessidades.' },
          { t:'Pessoas', d:'Valorizamos as pessoas, promovendo o trabalho em equipa, o desenvolvimento contínuo e um ambiente de respeito e colaboração.' },
          { t:'Inovação', d:'Investimos na melhoria contínua, na tecnologia e em novas soluções que impulsionam a eficiência e a evolução do setor.' },
          { t:'Compromisso', d:'Atuamos com responsabilidade, rigor e dedicação, cumprindo os nossos compromissos em cada projeto.' },
          { t:'Confiança', d:'Construímos relações duradouras baseadas na transparência, integridade e excelência dos nossos serviços.' },
        ],
        dadosTitle:'A Império Global em números',
        dados:[
          { v:'9', l:'anos de operação', d:'Desde 2017 a construir e a manter infraestruturas de acesso.' },
          { v:'50+', l:'profissionais especializados', d:'Equipas técnicas de campo e de gestão.' },
          { v:'2', l:'países', d:'Operação em Portugal e na Bélgica, com a mesma exigência técnica.' },
        ],
        presencaTitle:'Presença internacional',
        presenca:'Fundada em 2017, a Império Global evoluiu da instalação e manutenção de redes ADSL para as soluções de fibra ótica (FTTH) e infraestruturas de nova geração. Portugal é hoje o mercado principal e concentra a maior parte da operação; a presença na Bélgica reflete uma trajetória de crescimento sustentada, construída sobre a confiança de operadores, empresas privadas e entidades públicas. A operação em dois países permite-nos partilhar competências, escalar equipas e responder a projetos de grande dimensão com a mesma exigência técnica.',
      },
      servicos: {
        title:'Serviços — Império Global', desc:'Construção, expansão e manutenção de infraestruturas de telecomunicações: redes fixas, fibra ótica e cobre, manutenção preventiva e corretiva.',
        h1:'Serviços', eyebrow:'O que oferecemos',
        intro:'Projetamos, construímos e certificamos infraestruturas de telecomunicações, desenvolvendo soluções de elevada qualidade que garantem desempenho, fiabilidade e conectividade para um futuro cada vez mais digital.',
        items:[
          { i:'survey', t:'Survey e levantamento técnico', d:'Levantamento de campo e preparação de projeto para a execução das infraestruturas.' },
          { i:'aerial', t:'Construção de redes aéreas', d:'Instalação de infraestruturas de acesso em apoios aéreos, do traçado à ligação.' },
          { i:'underground', t:'Construção de redes subterrâneas', d:'Execução de condutas e traçados subterrâneos, coordenada com as entidades competentes.' },
          { i:'expand', t:'Expansão e ampliação de traçados', d:'Prolongamento e densificação de redes existentes para acompanhar a procura.' },
          { i:'maint', t:'Manutenção preventiva', d:'Planos de manutenção que asseguram a fiabilidade, disponibilidade e desempenho das redes.' },
          { i:'repair', t:'Diagnóstico e resolução de avarias', d:'Deteção e reparação de avarias com capacidade de resposta e redução do tempo de indisponibilidade.' },
          { i:'fiber', t:'Instalação e ligação de cabos de fibra ótica', d:'Lançamento, fusão e ligação de fibra ótica, do troço principal ao ponto de acesso.' },
          { i:'copper', t:'Instalação e ligação de cabos de cobre', d:'Instalação, ligação e certificação de infraestruturas em cobre.' },
          { i:'quality', t:'Controlo de qualidade e auditoria de redes', d:'Verificação, certificação e auditoria técnica das infraestruturas executadas.' },
        ],
        groups:[
          { i:'survey', home:false, img:'servicos/survey-e-projeto.jpg', t:'Survey e projeto', d:'Desenvolvemos estudos técnicos e projetos de telecomunicações com rigor, inovação e precisão, assegurando um planeamento eficiente e uma execução de excelência em todas as fases do projeto.', subs:['Survey técnico','Levantamento de campo','Desenvolvimento de projeto','Gestão e coordenação de projetos'] },
          { i:'build', home:true, img:'servicos/construcao-de-redes.jpg', t:'Construção de redes', d:'Executamos infraestruturas de telecomunicações com elevados padrões de qualidade, segurança e eficiência, assegurando uma implementação rigorosa e preparada para responder às exigências das redes do futuro.', subs:['Redes aéreas','Redes subterrâneas','Condutas','Traçados','Apoios e postes'] },
          { i:'fiber', home:true, img:'servicos/fibra-otica-e-cobre.jpg', t:'Fibra ótica e cobre', d:'Somos especialistas em soluções de fibra ótica e cobre, assegurando todas as fases da rede, desde a construção e instalação até à ligação, certificação, manutenção e resolução de avarias.', subs:['Lançamento de fibra','Fusão','Cabos de cobre','FTTH','Ligações','Ponto de acesso'] },
          { i:'activate', home:false, img:'servicos/instalacao-e-ativacao.jpg', fit:'contain', t:'Instalação e ativação de serviços', d:'Garantimos a instalação, configuração e ativação de serviços de telecomunicações, assegurando uma implementação eficiente e uma experiência de excelência para o cliente final, desde a preparação da rede até à entrada em funcionamento.', subs:['Instalação de equipamentos','Ativação de serviços','Entrega ao cliente final','End-to-end (E2E)'] },
          { i:'monitor', home:false, img:'servicos/supervisao-e-monitorizacao.jpg', semNum:true, t:'Supervisão e monitorização', d:'Coordenamos e supervisionamos as operações no terreno com rigor e precisão, assegurando uma execução eficiente, o cumprimento dos padrões de qualidade e a excelência operacional.', subs:['Supervisão de redes','Monitorização','Controlo operacional','Gestão de operações'] },
          { i:'maint', home:true, img:'servicos/manutencao-e-reparacao.jpg', t:'Manutenção e reparação', d:'A continuidade das comunicações depende de uma resposta rápida e eficaz. Asseguramos a manutenção preventiva e corretiva das redes, com diagnóstico preciso e intervenção especializada.', subs:['Manutenção preventiva','Manutenção corretiva','Diagnóstico de avarias','Reparação','Resposta rápida (SLA)'] },
          { i:'quality', home:false, img:'servicos/qualidade-e-auditoria.jpg', t:'Qualidade e auditoria', d:'Cada projeto é submetido a um rigoroso processo de verificação técnica, assegurando que todos os trabalhos são executados de acordo com os mais elevados requisitos técnicos e operacionais.', subs:['Controlo de qualidade','Auditoria de redes','Certificação','Verificação técnica'] },
          { i:'warehouse', home:false, img:'servicos/armazem-e-logistica.jpg', t:'Armazém e logística', d:'Oferecemos soluções de armazém e logística para empresas de diversos setores de atividade. Gerimos a receção, armazenamento, controlo, preparação e distribuição de materiais e equipamentos, assegurando uma operação eficiente, total rastreabilidade e uma gestão otimizada da cadeia logística.', subs:['Gestão de armazém','Receção e controlo de materiais','Rastreabilidade','Gestão logística','Suporte técnico'] },
        ],
      },
      areas: {
        title:'Áreas de Atuação — Império Global', desc:'Operação em Portugal e na Bélgica, ao serviço de operadores, empresas privadas e entidades públicas.',
        h1:'Áreas de Atuação', eyebrow:'Onde atuamos',
        intro:'Operamos em dois países europeus, com equipas próprias e capacidade de intervenção local.',
        roles:['Mercado principal','Expansão internacional'], flags:['pt','be'],
        paises:[
          { nome:'Portugal' },
          { nome:'Bélgica' },
        ],
        textoUnico:'Operamos em Portugal e na Bélgica na construção, expansão e manutenção de infraestruturas e redes de telecomunicações, ao serviço de operadores, empresas privadas e entidades públicas — com equipas próprias e capacidade de intervenção local em ambos os mercados.',
      },
      recrutamento: {
        title:'Recrutamento — Império Global', desc:'Junte-se a uma equipa em crescimento nas infraestruturas de telecomunicações em Portugal e na Bélgica.',
        h1:'Recrutamento', eyebrow:'Carreiras',
        intro:[
          'Na Império Global, acreditamos que o sucesso da empresa é construído pelas pessoas que fazem parte da nossa equipa.',
          'Se procura um novo desafio profissional e pretende integrar numa empresa sólida, dinâmica, inovadora e em constante crescimento, envie-nos a sua candidatura.',
        ],
        formTitle:'Candidatura espontânea',
        vagasTitle:'Vagas abertas',
        vagasIntro:'Estamos a reforçar as nossas equipas em Portugal. Candidate-se através do formulário abaixo ou envie o seu currículo para <a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a>.',
        vagasLocal:'Local de trabalho: Portugal.',
        vagas:[
          { t:'Técnicos de Telecomunicações — Fibra e Cobre', d:'Instalação, manutenção e reparação de redes de telecomunicações.', r:'Com ou sem experiência.' },
          { t:'Auxiliares de Telecomunicações', d:'Apoio aos técnicos na instalação e manutenção de redes, preparação de materiais e trabalhos no terreno.', r:'Com ou sem experiência.' },
          { t:'Auxiliares de Construção Civil', d:'Apoio e execução de trabalhos em obra, com cumprimento das normas de segurança.', r:'Com ou sem experiência.' },
          { t:'Manobradores de Máquinas', d:'Operação de máquinas em trabalhos de construção civil e infraestruturas.', r:'Experiência valorizada. Obrigatória carta de condução de pesados, conforme os requisitos da função.' },
        ],
        f:{ nome:'Nome', email:'Email', telefone:'Telefone', area:'Área de interesse', msg:'Mensagem', cv:'Currículo (PDF ou DOC, máx. 5 MB)', submit:'Enviar candidatura' },
        areas:['Fibra ótica e cobre','Construção e manutenção','Logística','Administrativo'],
        consent:'Li e aceito a <a href="{priv}">Política de Privacidade</a> e autorizo o tratamento dos meus dados para efeitos de recrutamento.',
        mailSubject:'🟦 Recrutamento · Nova candidatura — Império Global',
        mailAuto:'Obrigado pela sua candidatura. Recebemos os seus dados e a nossa equipa da Império Global entrará em contacto, caso o seu perfil corresponda às nossas necessidades. Com os melhores cumprimentos, Equipa Império Global.',
      },
      contacto: {
        title:'Contacto — Império Global', desc:'Fale connosco sobre o seu projeto de infraestruturas de telecomunicações em Portugal ou na Bélgica.',
        h1:'Contacto', eyebrow:'Fale connosco',
        intro:[
          'Se necessitar de informações sobre os nossos serviços ou de qualquer outro esclarecimento relacionado com a atividade da Império Global, não hesite em contactar-nos.',
          'Comprometemo-nos a responder com a máxima rapidez e profissionalismo.',
        ],
        formTitle:'Envie-nos uma mensagem',
        f:{ nome:'Nome', empresa:'Empresa', email:'Email', telefone:'Telefone', assunto:'Assunto', msg:'Mensagem', submit:'Enviar mensagem' },
        assuntos:['Pedido de proposta','Parceria','Recrutamento','Outro'],
        consent:'Li e aceito a <a href="{priv}">Política de Privacidade</a> e autorizo o tratamento dos meus dados para resposta ao meu pedido.',
        mailSubject:'🟢 Contacto · Novo pedido — Império Global',
        mailAuto:'Obrigado pelo seu contacto. Recebemos a sua mensagem e a nossa equipa da Império Global entrará em contacto o mais brevemente possível. Com os melhores cumprimentos, Equipa Império Global.',
        infoTitle:'Contactos',
        email:'administrativo@imperioglobal.eu',
        phone:'+351 249 882 229', phone2:'+351 249 897 510',
        morada:'Rua do Troviscal N.º 716, 2380-226 Bugalhos, Alcanena',
        mapa:'Mapa disponível em breve',
      },
      privacidade: {
        title:'Política de Privacidade — Império Global', desc:'Política de privacidade e tratamento de dados pessoais da Império Global, em conformidade com o RGPD.',
        h1:'Política de Privacidade', eyebrow:'RGPD',
        blocks:[
          ['Responsável pelo tratamento','O responsável pelo tratamento dos dados pessoais é a Império Global Telecomunicações Unipessoal, Lda. <!-- TODO: NIPC e morada da sede -->. Para qualquer questão relacionada com dados pessoais, contacte <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
          ['Dados recolhidos e finalidades','Recolhemos os dados que nos fornece através dos formulários de contacto e de recrutamento (nome, email, telefone, empresa, mensagem e, no caso de candidaturas, o currículo). Os dados são tratados para responder aos seus pedidos, gerir candidaturas e cumprir obrigações legais.'],
          ['Prazos de conservação','Os dados de contacto são conservados pelo período necessário à resposta e ao cumprimento de obrigações legais. Os currículos recebidos em processos de recrutamento são conservados por um período máximo de <!-- TODO: definir prazo, ex. 12 meses --> após a receção, salvo consentimento para conservação mais prolongada.'],
          ['Direitos do titular','Pode exercer, a qualquer momento, os direitos de acesso, retificação, apagamento, limitação, portabilidade e oposição ao tratamento dos seus dados, bem como retirar o consentimento. Para tal, contacte-nos por email. Tem ainda o direito de apresentar reclamação junto da Comissão Nacional de Proteção de Dados (CNPD).'],
          ['Cookies','Utilizamos cookies essenciais ao funcionamento do site e, mediante o seu consentimento, cookies de análise. Pode gerir a sua escolha através do banner de cookies.'],
          ['Contacto','Para exercer os seus direitos ou esclarecer dúvidas sobre esta política, contacte <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      canaldenuncias: {
        title:'Canal de Denúncias Interno — Império Global',
        desc:'Canal de denúncias interno da Império Global, em cumprimento da Lei n.º 93/2021 (Diretiva UE 2019/1937), com confidencialidade e proteção do denunciante.',
        eyebrow:'Conformidade', h1:'Canal de Denúncias Interno',
        intro:'A Império Global disponibiliza este canal para receber, em condições de confidencialidade e proteção do denunciante, comunicações relativas a irregularidades ou infrações de que se tenha conhecimento no âmbito profissional. O presente canal cumpre o disposto na Lei n.º 93/2021, de 20 de dezembro, que transpõe a Diretiva (UE) 2019/1937 do Parlamento Europeu e do Conselho, relativa à proteção das pessoas que denunciam violações do direito da União.',
        matTitle:'O que pode denunciar',
        matters:['Contratação pública','Serviços, produtos e mercados financeiros e prevenção do branqueamento de capitais','Segurança e conformidade dos produtos','Segurança dos transportes','Proteção do ambiente','Segurança dos alimentos e saúde animal','Saúde pública','Defesa do consumidor','Proteção da privacidade e dos dados pessoais e segurança das redes e sistemas de informação','Corrupção, fraude e conflitos de interesse','Assédio e discriminação no âmbito profissional'],
        garTitle:'Garantias',
        garantias:['Confidencialidade da identidade do denunciante e de terceiros mencionados na denúncia','Possibilidade de apresentação de denúncia anónima','Proteção contra atos de retaliação, nos termos do artigo 21.º da Lei n.º 93/2021','Análise das denúncias por responsável designado internamente, com isenção e imparcialidade','Comunicação da receção no prazo de 7 dias e do seguimento no prazo máximo de 3 meses'],
        comoTitle:'Como denunciar',
        comoIntro:'Disponibilizamos dois canais em paralelo. Para preservar o anonimato, recomenda-se o formulário, deixando em branco o campo de email.',
        canal1T:'Formulário (recomendado para anonimato)',
        canal1D:'Preencha os campos abaixo. O campo de email é opcional — se pretender manter o anonimato, não o preencha.',
        form:{
          assunto:'Assunto', categoria:'Categoria',
          categorias:['Contratação pública','Serviços e mercados financeiros','Segurança de produtos','Segurança dos transportes','Proteção do ambiente','Saúde pública','Defesa do consumidor','Proteção de dados','Corrupção e fraude','Assédio ou discriminação','Outra'],
          descricao:'Descrição da situação',
          evidencias:'Evidências (opcional · PDF, DOC ou imagem, máx. 10 MB)',
          email:'Email de contacto (opcional)',
          emailHint:'Deixe em branco para manter o anonimato. Se indicar um email, poderemos comunicar-lhe o seguimento.',
          declaro:'Declaro que a informação prestada é verdadeira e apresentada de boa fé, nos termos da Lei n.º 93/2021.',
          submit:'Submeter denúncia',
        },
        canal2T:'Email direto',
        canal2D:'Em alternativa, pode remeter a sua comunicação para o endereço dedicado do canal de denúncias.',
        footnote:'Este canal destina-se exclusivamente a denúncias de infrações ao abrigo da Lei n.º 93/2021. Para outros assuntos, consulte a nossa página de <a href="{contacto}">Contacto</a>.',
      },
      codigoetica: {
        title:'Código de Ética e Conduta — Império Global',
        desc:'Código de Ética e Conduta da Império Global: valores, princípios de conduta e relação com clientes, parceiros e colaboradores.',
        eyebrow:'Governação', h1:'Código de Ética e Conduta',
        updated:'Versão 1.0 · Próxima revisão em 12 meses', download:'Descarregar em PDF',
        sections:[
          { h:'1. Preâmbulo', body:'<p>O presente Código de Ética e Conduta estabelece os princípios e as regras de conduta que orientam a atividade da Império Global Telecomunicações Unipessoal, Lda. Aplica-se a todos os colaboradores, bem como a parceiros, fornecedores e demais terceiros que atuem em nome ou por conta da empresa.</p>' },
          { h:'2. Valores', body:'<p>A nossa conduta assenta em três valores:</p><ul><li><strong>Compromisso</strong> — cumprimos o que prometemos, com responsabilidade e rigor.</li><li><strong>Confiança</strong> — construímos relações sólidas através da transparência e da qualidade.</li><li><strong>Inovação</strong> — evoluímos continuamente para soluções mais eficientes e preparadas para o futuro.</li></ul>' },
          { h:'3. Princípios de conduta', body:'<ul><li><strong>Integridade e honestidade</strong> — atuamos com verdade e coerência entre o que dizemos e o que fazemos.</li><li><strong>Rigor técnico e segurança</strong> — cumprimos as normas técnicas e de segurança no trabalho, protegendo pessoas e infraestruturas.</li><li><strong>Respeito no local de trabalho</strong> — assumimos tolerância zero perante o assédio e a discriminação.</li><li><strong>Confidencialidade e proteção de dados</strong> — tratamos os dados pessoais em conformidade com o RGPD.</li><li><strong>Prevenção de conflitos de interesse</strong> — declaramos e evitamos situações que oponham interesses pessoais aos da empresa ou dos clientes.</li><li><strong>Concorrência leal</strong> — competimos com base no mérito técnico, respeitando o direito da concorrência.</li><li><strong>Anticorrupção e antissuborno</strong> — não oferecemos nem aceitamos vantagens indevidas, sob qualquer forma.</li><li><strong>Sustentabilidade ambiental</strong> — minimizamos o impacto ambiental das nossas operações.</li></ul>' },
          { h:'4. Relação com clientes e parceiros', body:'<p>Pautamos a relação com operadores, empreiteiros e entidades públicas pela transparência, pelo cumprimento dos compromissos contratuais e pela confidencialidade da informação a que temos acesso. Recusamos qualquer prática que comprometa a isenção na adjudicação ou execução de trabalhos.</p>' },
          { h:'5. Relação com colaboradores', body:'<p>Promovemos condições de trabalho seguras, o desenvolvimento profissional através da formação e a valorização baseada no mérito. Rejeitamos qualquer forma de discriminação em razão de origem, género, idade, convicções ou qualquer outra característica pessoal.</p>' },
          { h:'6. Cumprimento e comunicação de irregularidades', body:'<p>O incumprimento deste Código pode ser comunicado, em confidencialidade, através do nosso <a href="{canal}">Canal de Denúncias</a>, nos termos da Lei n.º 93/2021. A empresa garante a proteção do denunciante contra retaliação.</p>' },
          { h:'7. Aprovação e revisão', body:'<p>Este Código foi aprovado pela Administração da Império Global. <!-- TODO: data de aprovação --> Será revisto periodicamente, no prazo máximo de 12 meses, ou sempre que se justifique por alterações legais ou organizacionais.</p>' },
        ],
      },
      cookies: {
        title:'Política de Cookies — Império Global',
        desc:'Política de cookies do website da Império Global: o que são, que cookies utilizamos e como gerir o seu consentimento.',
        eyebrow:'RGPD', h1:'Política de Cookies',
        blocks:[
          ['O que são cookies','Cookies são pequenos ficheiros de texto guardados no seu dispositivo quando visita um website. Servem para o site funcionar corretamente e, mediante consentimento, para analisar a sua utilização.'],
          ['Cookies que utilizamos','Utilizamos cookies essenciais, necessários ao funcionamento do site e à memorização das suas preferências (por exemplo, a sua escolha quanto a cookies). Utilizamos ainda, apenas após o seu consentimento, cookies de análise que nos ajudam a compreender como o site é utilizado.'],
          ['Gestão do consentimento','No primeiro acesso é apresentado um aviso onde pode aceitar ou recusar os cookies de análise. A sua escolha é guardada no seu navegador e pode ser alterada a qualquer momento, limpando os dados do site no navegador.'],
          ['Como desativar cookies','Pode configurar o seu navegador para bloquear ou eliminar cookies. A desativação de cookies essenciais pode afetar o funcionamento do site.'],
          ['Contacto','Para questões sobre esta política, contacte <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      termos: {
        title:'Termos e Condições — Império Global',
        desc:'Termos e condições de utilização do website da Império Global.',
        eyebrow:'Legal', h1:'Termos e Condições',
        blocks:[
          ['Objeto','Os presentes termos regulam a utilização do website da Império Global Telecomunicações Unipessoal, Lda. A navegação no site implica a aceitação integral destes termos.'],
          ['Propriedade intelectual','Os conteúdos do site — textos, imagens, logótipos, grafismos e código — são propriedade da Império Global ou de terceiros que autorizaram a sua utilização, estando protegidos por direitos de propriedade intelectual. Não é permitida a reprodução sem autorização.'],
          ['Utilização permitida','O utilizador compromete-se a usar o site de forma lícita e a não praticar atos que possam prejudicar o seu funcionamento ou segurança.'],
          ['Limitação de responsabilidade','A informação disponibilizada tem caráter informativo. A Império Global não se responsabiliza por eventuais danos decorrentes da utilização do site ou da sua indisponibilidade temporária.'],
          ['Ligações para sites terceiros','O site pode conter ligações para sites de terceiros, sobre cujos conteúdos a Império Global não tem controlo nem responsabilidade.'],
          ['Lei aplicável e foro','Estes termos regem-se pela lei portuguesa. Para a resolução de qualquer litígio é competente o foro da comarca da sede da empresa, com renúncia a qualquer outro. <!-- TODO: confirmar comarca/sede -->'],
          ['Contacto','Para esclarecimentos, contacte <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      e404: {
        title:'Página não encontrada — Império Global', desc:'A página que procura não existe.',
        code:'404', h1:'Página não encontrada', text:'A página que procura não existe ou foi movida.', btn:'Voltar ao início',
      },
    },
  },

  en: {
    htmlLang: 'en',
    nav: { index:'Home', sobre:'About', servicos:'Services', areas:'Areas of Operation', blog:'Blog', recrutamento:'Careers', contacto:'Contact' },
    skip: 'Skip to content',
    tagline: 'Construction, expansion and maintenance of telecommunications infrastructure in Portugal and Belgium.',
    footer: { nav:'Navigation', empresa:'Company', contacto:'Contact', privacidade:'Privacy Policy', rights:'All rights reserved.',
      gov:'Company Policies', cookies:'Cookie Policy', termos:'Terms & Conditions',
      codigoetica:'Code of Ethics & Conduct', canaldenuncias:'Whistleblowing Channel' },
    cookies: { text:'We use cookies to improve your experience and analyse traffic. Analytics cookies are only loaded after your consent.', accept:'Accept', reject:'Decline', more:'Learn more' },
    cta: { title:'Want to know more?', text:'Talk to us and find out how we can support the growth of your business.', btn:'Contact us' },
    pages: {
      index: {
        title:'Império Global — Telecommunications infrastructure · Portugal and Belgium',
        desc:'Império Global builds, expands and maintains telecommunications infrastructure in Portugal and Belgium, serving operators, private companies and public entities.',
        heroTitle:'We develop infrastructure that connects people, businesses and communities.',
        heroSub:'End-to-end solutions for the construction, expansion and maintenance of telecommunications infrastructure. Serving operators, contractors and public entities.',
        ctaPrimary:'Contact us', ctaSecondary:'Our services',
        heroStats:[ { v:'9', l:'years of operation' }, { v:'50+', l:'specialised professionals' }, { v:'2', l:'countries of operation' } ],
        trust:'Trusted partner of leading operators.',
        servEyebrow:'What we do', servTitle:'Infrastructure that supports access networks',
        serv:[
          { i:'build', t:'Network construction', d:'Ground-up delivery of access infrastructure, with execution rigour and technical compliance.' },
          { i:'expand', t:'Route expansion', d:'Extension and densification of existing networks to keep pace with growing demand.' },
          { i:'maint', t:'Maintenance and fault repair', d:'Preventive and corrective maintenance ensuring the reliability, availability and performance of networks.' },
          { i:'fiber', t:'Optical fibre and copper', d:'Installation and connection of optical fibre and copper cables, from the main span to the access point.' },
        ],
        servAll:'View all services',
        whyEyebrow:'Why Império Global', whyTitle:'Technical solidity at every stage',
        pillars:[
          { i:'quality', t:'Execution rigour', d:'Rigorous technical processes, from planning to delivery, focused on compliance.' },
          { i:'monitor', t:'Reliability', d:'Infrastructure that ensures the reliability, availability and performance of networks.' },
          { i:'repair', t:'Responsiveness', d:'Teams and vehicles ready to intervene and reduce downtime.' },
          { i:'globe', t:'Scale', d:'Operations in two countries and the capacity to handle large-scale projects.' },
        ],
        stats:[ { n:50, pre:'+', l:'Employees' }, { n:2, pre:'', l:'Countries of operation' }, { n:20, pre:'', l:'Intervention vehicles' } ],
      },
      sobre: {
        title:'About — Império Global', desc:'Specialists in the construction, expansion and maintenance of telecommunications infrastructure, operating in Portugal and Belgium.',
        h1:'About Império Global', eyebrow:'Who we are',
        heroSub:'Specialists in the construction, installation, maintenance and certification of telecommunications infrastructure and networks.',
        heroCta:'Get in touch',
        intro:'Founded in 2017, Império Global Telecomunicações is a Portuguese company specialising in the construction, installation, maintenance and certification of telecommunications infrastructure and networks. With an experienced team and a strong commitment to quality, innovation and safety, we develop reliable, efficient solutions tailored to the needs of each project.',
        missaoT:'Our Mission',
        missao:'Our mission is to develop telecommunications solutions that ensure reliable, secure and efficient connections, contributing to the evolution of communication infrastructure. We operate with rigour, innovation and commitment, creating value for our clients and partners in every project.',
        visaoT:'Our Vision',
        visao:'To be a national and international reference in the delivery of technical infrastructure, distinguished by innovation, operational excellence and the trust of our clients, contributing to a more connected and sustainable future.',
        valoresT:'Our Values',
        valores:[
          { t:'Client focus', d:'We put our clients at the centre of everything we do, developing solutions tailored to their needs.' },
          { t:'People', d:'We value people, promoting teamwork, continuous development and an environment of respect and collaboration.' },
          { t:'Innovation', d:'We invest in continuous improvement, technology and new solutions that drive efficiency and the evolution of the sector.' },
          { t:'Commitment', d:'We act with responsibility, rigour and dedication, honouring our commitments in every project.' },
          { t:'Trust', d:'We build lasting relationships based on transparency, integrity and the excellence of our services.' },
        ],
        dadosTitle:'Império Global in numbers',
        dados:[
          { v:'9', l:'years of operation', d:'Building and maintaining access infrastructure since 2017.' },
          { v:'50+', l:'specialised professionals', d:'Field and management technical teams.' },
          { v:'2', l:'countries', d:'Operating in Portugal and Belgium with the same technical demands.' },
        ],
        presencaTitle:'International presence',
        presenca:'Founded in 2017, Império Global evolved from the installation and maintenance of ADSL networks to optical fibre (FTTH) solutions and next-generation infrastructure. Portugal is today the main market and concentrates most of the operation; our presence in Belgium reflects a sustained growth path, built on the trust of operators, private companies and public entities. Operating across two countries lets us share expertise, scale teams and take on large-scale projects with the same technical demands.',
      },
      servicos: {
        title:'Services — Império Global', desc:'Construction, expansion and maintenance of telecommunications infrastructure: fixed networks, optical fibre and copper, preventive and corrective maintenance.',
        h1:'Services', eyebrow:'What we offer',
        intro:'We design, build and certify telecommunications infrastructure, developing high-quality solutions that ensure performance, reliability and connectivity for an increasingly digital future.',
        items:[
          { i:'survey', t:'Survey and technical assessment', d:'Field survey and project preparation for the delivery of the infrastructure.' },
          { i:'aerial', t:'Aerial network construction', d:'Installation of access infrastructure on aerial supports, from route to connection.' },
          { i:'underground', t:'Underground network construction', d:'Delivery of ducts and underground routes, coordinated with the relevant authorities.' },
          { i:'expand', t:'Route expansion and extension', d:'Extension and densification of existing networks to keep pace with demand.' },
          { i:'maint', t:'Preventive maintenance', d:'Maintenance plans ensuring the reliability, availability and performance of networks.' },
          { i:'repair', t:'Fault diagnosis and repair', d:'Detection and repair of faults with fast response and reduced downtime.' },
          { i:'fiber', t:'Optical fibre installation and connection', d:'Laying, splicing and connecting optical fibre, from the main span to the access point.' },
          { i:'copper', t:'Copper cable installation and connection', d:'Installation, connection and certification of copper infrastructure.' },
          { i:'quality', t:'Quality control and network auditing', d:'Verification, certification and technical auditing of the infrastructure delivered.' },
        ],
        groups:[
          { i:'survey', home:false, img:'servicos/survey-e-projeto.jpg', t:'Survey & design', d:'Technical field survey and project development, with integrated management and coordination — the foundation for rigorous delivery.', subs:['Technical survey','Field assessment','Project development','Project management & coordination'] },
          { i:'build', home:true, img:'servicos/construcao-de-redes.jpg', t:'Network construction', d:'Construction of telecommunications infrastructure to high standards of quality, safety and efficiency, ensuring rigorous implementation ready to meet the demands of future networks.', subs:['Aerial networks','Underground networks','Ducts','Routes','Poles & supports'] },
          { i:'fiber', home:true, img:'servicos/fibra-otica-e-cobre.jpg', t:'Optical fibre & copper', d:'Delivery, maintenance and modernisation of optical fibre (FTTH) and copper infrastructure, from the main span to the access point.', subs:['Fibre laying','Splicing','Copper cables','FTTH','Connections','Access point'] },
          { i:'activate', home:false, img:'servicos/instalacao-e-ativacao.jpg', fit:'contain', t:'Installation & service activation', d:'Installation of equipment and technical solutions, activation and delivery of telecommunications services to the end customer, end-to-end.', subs:['Equipment installation','Service activation','End-customer delivery','End-to-end (E2E)'] },
          { i:'monitor', home:false, img:'servicos/supervisao-e-monitorizacao.jpg', semNum:true, t:'Supervision & monitoring', d:'Continuous supervision and monitoring of networks, ensuring operational control, performance and alignment of field operations.', subs:['Network supervision','Monitoring','Operational control','Operations management'] },
          { i:'maint', home:true, img:'servicos/manutencao-e-reparacao.jpg', t:'Maintenance & repair', d:'Preventive and corrective maintenance, with fault diagnosis, detection and repair and fast response to reduce downtime.', subs:['Preventive maintenance','Corrective maintenance','Fault diagnosis','Repair','Fast response (SLA)'] },
          { i:'quality', home:false, img:'servicos/qualidade-e-auditoria.jpg', t:'Quality & auditing', d:'Quality control and technical auditing of networks and infrastructure, with verification and certification of the work delivered.', subs:['Quality control','Network auditing','Certification','Technical verification'] },
          { i:'warehouse', home:false, img:'servicos/armazem-e-logistica.jpg', t:'Warehousing & logistics', d:'Warehousing and inventory management, logistics management and technical support — ensuring availability, traceability and operational continuity.', subs:['Warehouse management','Material receipt & control','Traceability','Logistics management','Technical support'] },
        ],
      },
      areas: {
        title:'Areas of Operation — Império Global', desc:'Operating in Portugal and Belgium, serving operators, private companies and public entities.',
        h1:'Areas of Operation', eyebrow:'Where we operate',
        intro:'We operate in two European countries, with in-house teams and local intervention capacity.',
        roles:['Main market','International expansion'], flags:['pt','be'],
        paises:[
          { nome:'Portugal' },
          { nome:'Belgium' },
        ],
        textoUnico:'We operate in Portugal and Belgium in the construction, expansion and maintenance of telecommunications infrastructure and networks, serving operators, private companies and public entities — with our own teams and local intervention capability in both markets.',
      },
      recrutamento: {
        title:'Careers — Império Global', desc:'Join a growing team in telecommunications infrastructure in Portugal and Belgium.',
        h1:'Careers', eyebrow:'Careers',
        intro:[
          'At Império Global, we believe the company\'s success is built by the people who are part of our team.',
          'If you are looking for a new professional challenge and wish to join a solid, dynamic, innovative and constantly growing company, send us your application.',
        ],
        formTitle:'Open application',
        vagasTitle:'Open positions',
        vagasIntro:'We are strengthening our teams in Portugal. Apply using the form below or send your CV to <a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a>.',
        vagasLocal:'Workplace: Portugal.',
        vagas:[
          { t:'Telecommunications Technicians — Fibre and Copper', d:'Installation, maintenance and repair of telecommunications networks.', r:'With or without experience.' },
          { t:'Telecommunications Assistants', d:'Supporting technicians in network installation and maintenance, preparing materials and field work.', r:'With or without experience.' },
          { t:'Civil Construction Assistants', d:'Supporting and carrying out on-site work in compliance with safety regulations.', r:'With or without experience.' },
          { t:'Machine Operators', d:'Operating machinery in civil construction and infrastructure works.', r:'Experience valued. Heavy vehicle driving licence required, according to the role\'s requirements.' },
        ],
        f:{ nome:'Name', email:'Email', telefone:'Phone', area:'Area of interest', msg:'Message', cv:'Résumé (PDF or DOC, max. 5 MB)', submit:'Send application' },
        areas:['Optical fibre and copper','Construction and maintenance','Logistics','Administrative'],
        consent:'I have read and accept the <a href="{priv}">Privacy Policy</a> and consent to the processing of my data for recruitment purposes.',
        mailSubject:'🟦 Careers · New application — Império Global',
        mailAuto:'Thank you for your application. We have received your details and our team at Império Global will be in touch should your profile match our needs. Kind regards, The Império Global Team.',
      },
      contacto: {
        title:'Contact — Império Global', desc:'Talk to us about your telecommunications infrastructure project in Portugal or Belgium.',
        h1:'Contact', eyebrow:'Get in touch',
        intro:[
          'If you need information about our services or any other clarification regarding Império Global\'s activity, please do not hesitate to contact us.',
          'We are committed to responding with the utmost speed and professionalism.',
        ],
        formTitle:'Send us a message',
        f:{ nome:'Name', empresa:'Company', email:'Email', telefone:'Phone', assunto:'Subject', msg:'Message', submit:'Send message' },
        assuntos:['Request for proposal','Partnership','Careers','Other'],
        consent:'I have read and accept the <a href="{priv}">Privacy Policy</a> and consent to the processing of my data to respond to my request.',
        mailSubject:'🟢 Contact · New enquiry — Império Global',
        mailAuto:'Thank you for your message. We have received your request and our team at Império Global will get back to you as soon as possible. Kind regards, The Império Global Team.',
        infoTitle:'Contacts', email:'administrativo@imperioglobal.eu', phone:'+351 249 882 229', phone2:'+351 249 897 510',
        morada:'Rua do Troviscal N.º 716, 2380-226 Bugalhos, Alcanena', mapa:'Map available soon',
      },
      privacidade: {
        title:'Privacy Policy — Império Global', desc:'Privacy and personal data policy of Império Global, in accordance with the GDPR.',
        h1:'Privacy Policy', eyebrow:'GDPR',
        blocks:[
          ['Data controller','The controller of personal data is Império Global Telecomunicações Unipessoal, Lda. <!-- TODO: tax number and registered address -->. For any question regarding personal data, contact <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
          ['Data collected and purposes','We collect the data you provide through the contact and recruitment forms (name, email, phone, company, message and, for applications, your résumé). Data is processed to respond to your requests, manage applications and comply with legal obligations.'],
          ['Retention periods','Contact data is kept for as long as necessary to respond and to comply with legal obligations. Résumés received in recruitment processes are kept for a maximum period of <!-- TODO: define period, e.g. 12 months --> after receipt, unless consent is given for longer retention.'],
          ['Your rights','You may exercise, at any time, the rights of access, rectification, erasure, restriction, portability and objection to the processing of your data, as well as withdraw consent. To do so, contact us by email. You also have the right to lodge a complaint with the supervisory authority.'],
          ['Cookies','We use cookies essential to the operation of the site and, with your consent, analytics cookies. You can manage your choice through the cookie banner.'],
          ['Contact','To exercise your rights or clarify any question about this policy, contact <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      canaldenuncias: {
        title:'Internal Whistleblowing Channel — Império Global',
        desc:'Império Global internal whistleblowing channel, in compliance with Portuguese Law 93/2021 (EU Directive 2019/1937), with confidentiality and whistleblower protection.',
        eyebrow:'Compliance', h1:'Internal Whistleblowing Channel',
        intro:'Império Global provides this channel to receive, under conditions of confidentiality and protection of the whistleblower, reports of irregularities or infringements witnessed in a professional context. This channel complies with Portuguese Law 93/2021 of 20 December, which transposes Directive (EU) 2019/1937 of the European Parliament and of the Council on the protection of persons who report breaches of Union law.',
        matTitle:'What you can report',
        matters:['Public procurement','Financial services, products and markets and prevention of money laundering','Product safety and compliance','Transport safety','Protection of the environment','Food safety and animal health','Public health','Consumer protection','Protection of privacy and personal data, and security of networks and information systems','Corruption, fraud and conflicts of interest','Harassment and discrimination in a professional context'],
        garTitle:'Guarantees',
        garantias:['Confidentiality of the whistleblower and of third parties mentioned in the report','Possibility of submitting an anonymous report','Protection against retaliation, under Article 21 of Law 93/2021','Reports handled by an internally designated officer, impartially','Acknowledgement of receipt within 7 days and follow-up within a maximum of 3 months'],
        comoTitle:'How to report',
        comoIntro:'Two channels are available in parallel. To preserve anonymity, we recommend the form, leaving the email field blank.',
        canal1T:'Form (recommended for anonymity)',
        canal1D:'Complete the fields below. The email field is optional — to remain anonymous, leave it blank.',
        form:{
          assunto:'Subject', categoria:'Category',
          categorias:['Public procurement','Financial services and markets','Product safety','Transport safety','Protection of the environment','Public health','Consumer protection','Data protection','Corruption and fraud','Harassment or discrimination','Other'],
          descricao:'Description of the situation',
          evidencias:'Evidence (optional · PDF, DOC or image, max. 10 MB)',
          email:'Contact email (optional)',
          emailHint:'Leave blank to remain anonymous. If you provide an email, we can inform you of the follow-up.',
          declaro:'I declare that the information provided is true and submitted in good faith, under Law 93/2021.',
          submit:'Submit report',
        },
        canal2T:'Direct email',
        canal2D:'Alternatively, you may send your report to the channel’s dedicated email address.',
        footnote:'This channel is intended exclusively for reports of breaches under Law 93/2021. For other matters, please see our <a href="{contacto}">Contact</a> page.',
      },
      codigoetica: {
        title:'Code of Ethics & Conduct — Império Global',
        desc:'Império Global Code of Ethics and Conduct: values, conduct principles and relationships with clients, partners and employees.',
        eyebrow:'Governance', h1:'Code of Ethics & Conduct',
        updated:'Version 1.0 · Next review in 12 months', download:'Download as PDF',
        sections:[
          { h:'1. Preamble', body:'<p>This Code of Ethics and Conduct sets out the principles and rules of conduct that guide the activity of Império Global Telecomunicações Unipessoal, Lda. It applies to all employees, as well as to partners, suppliers and other third parties acting in the name of or on behalf of the company.</p>' },
          { h:'2. Values', body:'<p>Our conduct rests on three values:</p><ul><li><strong>Commitment</strong> — we deliver on what we promise, with responsibility and rigour.</li><li><strong>Trust</strong> — we build solid relationships through transparency and quality.</li><li><strong>Innovation</strong> — we continuously evolve towards more efficient, future-ready solutions.</li></ul>' },
          { h:'3. Principles of conduct', body:'<ul><li><strong>Integrity and honesty</strong> — we act truthfully and consistently between what we say and do.</li><li><strong>Technical rigour and safety</strong> — we comply with technical and workplace safety standards, protecting people and infrastructure.</li><li><strong>Respect in the workplace</strong> — we adopt zero tolerance of harassment and discrimination.</li><li><strong>Confidentiality and data protection</strong> — we process personal data in accordance with the GDPR.</li><li><strong>Prevention of conflicts of interest</strong> — we declare and avoid situations that pit personal interests against those of the company or clients.</li><li><strong>Fair competition</strong> — we compete on technical merit, respecting competition law.</li><li><strong>Anti-corruption and anti-bribery</strong> — we neither offer nor accept undue advantages of any kind.</li><li><strong>Environmental sustainability</strong> — we minimise the environmental impact of our operations.</li></ul>' },
          { h:'4. Relationship with clients and partners', body:'<p>We conduct our relationships with operators, contractors and public entities with transparency, fulfilling contractual commitments and protecting the confidentiality of the information we access. We reject any practice that compromises impartiality in the award or execution of work.</p>' },
          { h:'5. Relationship with employees', body:'<p>We promote safe working conditions, professional development through training and merit-based recognition. We reject any form of discrimination based on origin, gender, age, beliefs or any other personal characteristic.</p>' },
          { h:'6. Compliance and reporting of irregularities', body:'<p>Breaches of this Code may be reported, in confidence, through our <a href="{canal}">Whistleblowing Channel</a>, under Law 93/2021. The company guarantees the protection of whistleblowers against retaliation.</p>' },
          { h:'7. Approval and review', body:'<p>This Code was approved by the Management of Império Global. <!-- TODO: approval date --> It will be reviewed periodically, within a maximum of 12 months, or whenever justified by legal or organisational changes.</p>' },
        ],
      },
      cookies: {
        title:'Cookie Policy — Império Global',
        desc:'Cookie policy of the Império Global website: what cookies are, which ones we use and how to manage your consent.',
        eyebrow:'GDPR', h1:'Cookie Policy',
        blocks:[
          ['What cookies are','Cookies are small text files stored on your device when you visit a website. They allow the site to function correctly and, with your consent, to analyse how it is used.'],
          ['Cookies we use','We use essential cookies, necessary for the site to work and to remember your preferences (for example, your cookie choice). We also use, only after your consent, analytics cookies that help us understand how the site is used.'],
          ['Managing consent','On your first visit a notice is shown where you can accept or decline analytics cookies. Your choice is stored in your browser and can be changed at any time by clearing the site data in your browser.'],
          ['How to disable cookies','You can configure your browser to block or delete cookies. Disabling essential cookies may affect how the site works.'],
          ['Contact','For questions about this policy, contact <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      termos: {
        title:'Terms & Conditions — Império Global',
        desc:'Terms and conditions of use of the Império Global website.',
        eyebrow:'Legal', h1:'Terms & Conditions',
        blocks:[
          ['Purpose','These terms govern the use of the website of Império Global Telecomunicações Unipessoal, Lda. Browsing the site implies full acceptance of these terms.'],
          ['Intellectual property','The site’s content — texts, images, logos, graphics and code — is the property of Império Global or of third parties who authorised its use, protected by intellectual property rights. Reproduction without authorisation is not permitted.'],
          ['Permitted use','The user undertakes to use the site lawfully and not to carry out acts that may harm its operation or security.'],
          ['Limitation of liability','The information provided is for informational purposes. Império Global is not liable for any damages arising from the use of the site or its temporary unavailability.'],
          ['Links to third-party sites','The site may contain links to third-party sites, over whose content Império Global has no control or responsibility.'],
          ['Applicable law and jurisdiction','These terms are governed by Portuguese law. Any dispute shall be subject to the courts of the company’s registered seat, to the exclusion of any other. <!-- TODO: confirm jurisdiction/seat -->'],
          ['Contact','For clarifications, contact <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      e404: { title:'Page not found — Império Global', desc:'The page you are looking for does not exist.', code:'404', h1:'Page not found', text:'The page you are looking for does not exist or has been moved.', btn:'Back to home' },
    },
  },

  fr: {
    htmlLang: 'fr',
    nav: { index:'Accueil', sobre:'À propos', servicos:'Services', areas:"Zones d'intervention", blog:'Blog', recrutamento:'Recrutement', contacto:'Contact' },
    skip: 'Aller au contenu',
    tagline: "Construction, expansion et maintenance d'infrastructures de télécommunications au Portugal et en Belgique.",
    footer: { nav:'Navigation', empresa:'Entreprise', contacto:'Contact', privacidade:'Politique de confidentialité', rights:'Tous droits réservés.',
      gov:'Politiques de l’entreprise', cookies:'Politique de cookies', termos:'Conditions générales',
      codigoetica:'Code d’éthique et de conduite', canaldenuncias:'Canal de signalement' },
    cookies: { text:"Nous utilisons des cookies pour améliorer votre expérience et analyser le trafic. Les cookies d'analyse ne sont chargés qu'après votre consentement.", accept:'Accepter', reject:'Refuser', more:'En savoir plus' },
    cta: { title:'Vous souhaitez en savoir plus ?', text:'Parlez-nous et découvrez comment nous pouvons soutenir la croissance de votre activité.', btn:'Contactez-nous' },
    pages: {
      index: {
        title:'Império Global — Infrastructures de télécommunications · Portugal et Belgique',
        desc:"Império Global construit, étend et entretient des infrastructures de télécommunications au Portugal et en Belgique, au service des opérateurs, des entreprises privées et des entités publiques.",
        heroTitle:'Nous développons des infrastructures qui relient les personnes, les entreprises et les communautés.',
        heroSub:"Des solutions end-to-end pour la construction, l'expansion et la maintenance d'infrastructures de télécommunications. Au service des opérateurs, des entreprises de travaux et des entités publiques.",
        ctaPrimary:'Contactez-nous', ctaSecondary:'Nos services',
        heroStats:[ { v:'9', l:'ans d’activité' }, { v:'50+', l:'professionnels spécialisés' }, { v:'2', l:'pays d’activité' } ],
        trust:"Partenaire d'opérateurs de référence.",
        servEyebrow:'Ce que nous faisons', servTitle:"Des infrastructures qui soutiennent les réseaux d'accès",
        serv:[
          { i:'build', t:'Construction de réseaux', d:"Déploiement d'infrastructures d'accès de A à Z, avec rigueur d'exécution et conformité technique." },
          { i:'expand', t:'Expansion des tracés', d:'Extension et densification des réseaux existants pour suivre la croissance de la demande.' },
          { i:'maint', t:'Maintenance et réparation de pannes', d:'Maintenance préventive et corrective assurant la fiabilité, la disponibilité et la performance des réseaux.' },
          { i:'fiber', t:'Fibre optique et cuivre', d:"Installation et raccordement de câbles en fibre optique et en cuivre, du tronçon principal au point d'accès." },
        ],
        servAll:'Voir tous les services',
        whyEyebrow:'Pourquoi Império Global', whyTitle:'Une solidité technique à chaque étape',
        pillars:[
          { i:'quality', t:"Rigueur d'exécution", d:"Des processus techniques rigoureux, de la planification à la livraison, axés sur la conformité." },
          { i:'monitor', t:'Fiabilité', d:'Des infrastructures qui assurent la fiabilité, la disponibilité et la performance des réseaux.' },
          { i:'repair', t:'Réactivité', d:"Des équipes et des véhicules prêts à intervenir et à réduire les temps d'indisponibilité." },
          { i:'globe', t:"Vision d'échelle", d:"Une activité dans deux pays et la capacité de mener des projets d'envergure." },
        ],
        stats:[ { n:50, pre:'+', l:'Collaborateurs' }, { n:2, pre:'', l:'Pays' }, { n:20, pre:'', l:"Véhicules d'intervention" } ],
      },
      sobre: {
        title:'À propos — Império Global', desc:"Spécialistes de la construction, de l'expansion et de la maintenance d'infrastructures de télécommunications, au Portugal et en Belgique.",
        h1:'À propos d’Império Global', eyebrow:'Qui sommes-nous',
        heroSub:"Spécialistes de la construction, de l'installation, de la maintenance et de la certification d'infrastructures et de réseaux de télécommunications.",
        heroCta:'Contactez-nous',
        intro:"Fondée en 2017, Império Global Telecomunicações est une entreprise portugaise spécialisée dans la construction, l'installation, la maintenance et la certification d'infrastructures et de réseaux de télécommunications. Avec une équipe expérimentée et un engagement fort envers la qualité, l'innovation et la sécurité, nous développons des solutions fiables et efficaces, adaptées aux besoins de chaque projet.",
        missaoT:'Notre Mission',
        missao:"Notre mission est de développer des solutions de télécommunications garantissant des connexions fiables, sûres et efficaces, contribuant à l'évolution des infrastructures de communication. Nous agissons avec rigueur, innovation et engagement, en créant de la valeur pour nos clients et partenaires dans chaque projet.",
        visaoT:'Notre Vision',
        visao:"Être une référence nationale et internationale dans la réalisation d'infrastructures techniques, en nous distinguant par l'innovation, l'excellence opérationnelle et la confiance de nos clients, pour un avenir plus connecté et durable.",
        valoresT:'Nos Valeurs',
        valores:[
          { t:'Orientation client', d:"Nous plaçons nos clients au cœur de tout ce que nous faisons, en développant des solutions adaptées à leurs besoins." },
          { t:'Les personnes', d:"Nous valorisons les personnes, en favorisant le travail d'équipe, le développement continu et un environnement de respect et de collaboration." },
          { t:'Innovation', d:"Nous investissons dans l'amélioration continue, la technologie et de nouvelles solutions qui stimulent l'efficacité et l'évolution du secteur." },
          { t:'Engagement', d:'Nous agissons avec responsabilité, rigueur et dévouement, en honorant nos engagements dans chaque projet.' },
          { t:'Confiance', d:"Nous bâtissons des relations durables fondées sur la transparence, l'intégrité et l'excellence de nos services." },
        ],
        dadosTitle:'Império Global en chiffres',
        dados:[
          { v:'9', l:'ans d’activité', d:'Construction et maintenance d’infrastructures d’accès depuis 2017.' },
          { v:'50+', l:'professionnels spécialisés', d:'Équipes techniques de terrain et de gestion.' },
          { v:'2', l:'pays', d:'Activité au Portugal et en Belgique, avec la même exigence technique.' },
        ],
        presencaTitle:'Présence internationale',
        presenca:"Fondée en 2017, Império Global est passée de l'installation et de la maintenance de réseaux ADSL aux solutions de fibre optique (FTTH) et aux infrastructures de nouvelle génération. Le Portugal est aujourd'hui le marché principal et concentre l'essentiel de l'activité ; notre présence en Belgique reflète une trajectoire de croissance durable, bâtie sur la confiance des opérateurs, des entreprises privées et des entités publiques. Cette activité dans deux pays nous permet de partager les compétences, de faire évoluer les équipes et de mener des projets d'envergure avec la même exigence technique.",
      },
      servicos: {
        title:'Services — Império Global', desc:"Construction, expansion et maintenance d'infrastructures de télécommunications : réseaux fixes, fibre optique et cuivre, maintenance préventive et corrective.",
        h1:'Services', eyebrow:'Notre offre',
        intro:"Nous concevons, construisons et certifions des infrastructures de télécommunications, en développant des solutions de haute qualité qui garantissent performance, fiabilité et connectivité pour un avenir toujours plus numérique.",
        items:[
          { i:'survey', t:'Survey et relevé technique', d:"Relevé de terrain et préparation du projet pour la réalisation des infrastructures." },
          { i:'aerial', t:'Construction de réseaux aériens', d:"Installation d'infrastructures d'accès sur appuis aériens, du tracé au raccordement." },
          { i:'underground', t:'Construction de réseaux souterrains', d:"Réalisation de conduites et de tracés souterrains, coordonnée avec les autorités compétentes." },
          { i:'expand', t:'Expansion et extension des tracés', d:'Extension et densification des réseaux existants pour suivre la demande.' },
          { i:'maint', t:'Maintenance préventive', d:'Des plans de maintenance qui assurent la fiabilité, la disponibilité et la performance des réseaux.' },
          { i:'repair', t:'Diagnostic et résolution de pannes', d:"Détection et réparation des pannes avec réactivité et réduction des temps d'indisponibilité." },
          { i:'fiber', t:'Installation et raccordement de fibre optique', d:"Tirage, soudure et raccordement de la fibre optique, du tronçon principal au point d'accès." },
          { i:'copper', t:'Installation et raccordement de câbles en cuivre', d:"Installation, raccordement et certification d'infrastructures en cuivre." },
          { i:'quality', t:'Contrôle qualité et audit des réseaux', d:"Vérification, certification et audit technique des infrastructures réalisées." },
        ],
        groups:[
          { i:'survey', home:false, img:'servicos/survey-e-projeto.jpg', t:'Survey & projet', d:"Relevé technique de terrain et développement de projet, avec gestion et coordination intégrées — la base d'une réalisation rigoureuse.", subs:['Survey technique','Relevé de terrain','Développement de projet','Gestion et coordination de projets'] },
          { i:'build', home:true, img:'servicos/construcao-de-redes.jpg', t:'Construction de réseaux', d:"Nous réalisons des infrastructures de télécommunications selon des standards élevés de qualité, de sécurité et d'efficacité, garantissant une mise en œuvre rigoureuse et prête à répondre aux exigences des réseaux de demain.", subs:['Réseaux aériens','Réseaux souterrains','Conduites','Tracés','Appuis et poteaux'] },
          { i:'fiber', home:true, img:'servicos/fibra-otica-e-cobre.jpg', t:'Fibre optique & cuivre', d:"Réalisation, maintenance et modernisation d'infrastructures en fibre optique (FTTH) et cuivre, du tronçon principal au point d'accès.", subs:['Tirage de fibre','Soudure','Câbles cuivre','FTTH','Raccordements',"Point d'accès"] },
          { i:'activate', home:false, img:'servicos/instalacao-e-ativacao.jpg', fit:'contain', t:'Installation & activation de services', d:"Installation d'équipements et de solutions techniques, activation et livraison de services de télécommunications au client final, end-to-end.", subs:["Installation d'équipements",'Activation de services','Livraison au client final','End-to-end (E2E)'] },
          { i:'monitor', home:false, img:'servicos/supervisao-e-monitorizacao.jpg', semNum:true, t:'Supervision & surveillance', d:'Supervision et surveillance continue des réseaux, assurant le contrôle opérationnel, la performance et la coordination des opérations sur le terrain.', subs:['Supervision de réseaux','Surveillance','Contrôle opérationnel','Gestion des opérations'] },
          { i:'maint', home:true, img:'servicos/manutencao-e-reparacao.jpg', t:'Maintenance & réparation', d:"Maintenance préventive et corrective, avec diagnostic, détection et résolution de pannes et réactivité pour réduire les temps d'indisponibilité.", subs:['Maintenance préventive','Maintenance corrective','Diagnostic de pannes','Réparation','Réponse rapide (SLA)'] },
          { i:'quality', home:false, img:'servicos/qualidade-e-auditoria.jpg', t:'Qualité & audit', d:'Contrôle qualité et audit technique des réseaux et infrastructures, avec vérification et certification des travaux réalisés.', subs:['Contrôle qualité','Audit de réseaux','Certification','Vérification technique'] },
          { i:'warehouse', home:false, img:'servicos/armazem-e-logistica.jpg', t:'Entrepôt & logistique', d:"Stockage et gestion d'entrepôt, gestion logistique et support technique — garantissant disponibilité, traçabilité et continuité des opérations.", subs:["Gestion d'entrepôt",'Réception et contrôle des matériaux','Traçabilité','Gestion logistique','Support technique'] },
        ],
      },
      areas: {
        title:"Zones d'intervention — Império Global", desc:'Activité au Portugal et en Belgique, au service des opérateurs, des entreprises privées et des entités publiques.',
        h1:"Zones d'intervention", eyebrow:'Où nous intervenons',
        intro:'Nous intervenons dans deux pays européens, avec des équipes internes et une capacité d’intervention locale.',
        roles:['Marché principal','Expansion internationale'], flags:['pt','be'],
        paises:[
          { nome:'Portugal' },
          { nome:'Belgique' },
        ],
        textoUnico:"Nous intervenons au Portugal et en Belgique dans la construction, l'expansion et la maintenance d'infrastructures et de réseaux de télécommunications, au service des opérateurs, des entreprises privées et des entités publiques — avec nos propres équipes et une capacité d'intervention locale sur les deux marchés.",
      },
      recrutamento: {
        title:'Recrutement — Império Global', desc:"Rejoignez une équipe en croissance dans les infrastructures de télécommunications au Portugal et en Belgique.",
        h1:'Recrutement', eyebrow:'Carrières',
        intro:[
          'Chez Império Global, nous croyons que le succès de l’entreprise repose sur les personnes qui composent notre équipe.',
          'Si vous recherchez un nouveau défi professionnel et souhaitez rejoindre une entreprise solide, dynamique, innovante et en pleine croissance, envoyez-nous votre candidature.',
        ],
        formTitle:'Candidature spontanée',
        vagasTitle:'Postes à pourvoir',
        vagasIntro:'Nous renforçons nos équipes au Portugal. Postulez via le formulaire ci-dessous ou envoyez votre CV à <a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a>.',
        vagasLocal:'Lieu de travail : Portugal.',
        vagas:[
          { t:'Techniciens en télécommunications — Fibre et cuivre', d:'Installation, maintenance et réparation de réseaux de télécommunications.', r:'Avec ou sans expérience.' },
          { t:'Assistants en télécommunications', d:'Appui aux techniciens pour l’installation et la maintenance des réseaux, préparation du matériel et travaux sur le terrain.', r:'Avec ou sans expérience.' },
          { t:'Manœuvres en construction civile', d:'Appui et exécution de travaux sur chantier, dans le respect des normes de sécurité.', r:'Avec ou sans expérience.' },
          { t:'Conducteurs d’engins', d:'Conduite d’engins sur des travaux de construction civile et d’infrastructures.', r:'Expérience appréciée. Permis poids lourds obligatoire, selon les exigences du poste.' },
        ],
        f:{ nome:'Nom', email:'Email', telefone:'Téléphone', area:'Domaine d’intérêt', msg:'Message', cv:'CV (PDF ou DOC, max. 5 Mo)', submit:'Envoyer la candidature' },
        areas:['Fibre optique et cuivre','Construction et maintenance','Logistique','Administratif'],
        consent:'J’ai lu et j’accepte la <a href="{priv}">Politique de confidentialité</a> et je consens au traitement de mes données à des fins de recrutement.',
        mailSubject:'🟦 Recrutement · Nouvelle candidature — Império Global',
        mailAuto:'Merci pour votre candidature. Nous avons bien reçu vos informations et notre équipe Império Global vous contactera si votre profil correspond à nos besoins. Cordialement, l’équipe Império Global.',
      },
      contacto: {
        title:'Contact — Império Global', desc:"Parlez-nous de votre projet d'infrastructures de télécommunications au Portugal ou en Belgique.",
        h1:'Contact', eyebrow:'Contactez-nous',
        intro:[
          "Si vous avez besoin d'informations sur nos services ou de tout autre éclaircissement concernant l'activité d'Império Global, n'hésitez pas à nous contacter.",
          'Nous nous engageons à répondre avec la plus grande rapidité et le plus grand professionnalisme.',
        ],
        formTitle:'Envoyez-nous un message',
        f:{ nome:'Nom', empresa:'Entreprise', email:'Email', telefone:'Téléphone', assunto:'Objet', msg:'Message', submit:'Envoyer le message' },
        assuntos:['Demande de devis','Partenariat','Recrutement','Autre'],
        consent:'J’ai lu et j’accepte la <a href="{priv}">Politique de confidentialité</a> et je consens au traitement de mes données pour répondre à ma demande.',
        mailSubject:'🟢 Contact · Nouvelle demande — Império Global',
        mailAuto:'Merci pour votre message. Nous avons bien reçu votre demande et notre équipe Império Global vous répondra dans les plus brefs délais. Cordialement, l’équipe Império Global.',
        infoTitle:'Contacts', email:'administrativo@imperioglobal.eu', phone:'+351 249 882 229', phone2:'+351 249 897 510',
        morada:'Rua do Troviscal N.º 716, 2380-226 Bugalhos, Alcanena', mapa:'Carte disponible prochainement',
      },
      privacidade: {
        title:'Politique de confidentialité — Império Global', desc:'Politique de confidentialité et de traitement des données personnelles d’Império Global, conforme au RGPD.',
        h1:'Politique de confidentialité', eyebrow:'RGPD',
        blocks:[
          ['Responsable du traitement','Le responsable du traitement des données personnelles est Império Global Telecomunicações Unipessoal, Lda. <!-- TODO: numéro fiscal et adresse du siège -->. Pour toute question relative aux données personnelles, contactez <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
          ['Données collectées et finalités','Nous collectons les données que vous fournissez via les formulaires de contact et de recrutement (nom, email, téléphone, entreprise, message et, pour les candidatures, votre CV). Les données sont traitées pour répondre à vos demandes, gérer les candidatures et respecter les obligations légales.'],
          ['Durées de conservation','Les données de contact sont conservées le temps nécessaire à la réponse et au respect des obligations légales. Les CV reçus dans le cadre du recrutement sont conservés pour une durée maximale de <!-- TODO: définir la durée, ex. 12 mois --> après réception, sauf consentement à une conservation plus longue.'],
          ['Vos droits','Vous pouvez exercer à tout moment les droits d’accès, de rectification, d’effacement, de limitation, de portabilité et d’opposition au traitement de vos données, et retirer votre consentement. Pour cela, contactez-nous par email. Vous avez également le droit d’introduire une réclamation auprès de l’autorité de contrôle compétente.'],
          ['Cookies','Nous utilisons des cookies essentiels au fonctionnement du site et, avec votre consentement, des cookies d’analyse. Vous pouvez gérer votre choix via le bandeau de cookies.'],
          ['Contact','Pour exercer vos droits ou toute question sur cette politique, contactez <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      canaldenuncias: {
        title:'Canal de signalement interne — Império Global',
        desc:'Canal de signalement interne d’Império Global, conforme à la loi portugaise 93/2021 (directive UE 2019/1937), avec confidentialité et protection du lanceur d’alerte.',
        eyebrow:'Conformité', h1:'Canal de signalement interne',
        intro:'Império Global met à disposition ce canal pour recevoir, dans des conditions de confidentialité et de protection du lanceur d’alerte, des communications relatives à des irrégularités ou infractions dont on a connaissance dans un contexte professionnel. Ce canal est conforme à la loi portugaise 93/2021 du 20 décembre, qui transpose la directive (UE) 2019/1937 du Parlement européen et du Conseil sur la protection des personnes qui signalent des violations du droit de l’Union.',
        matTitle:'Ce que vous pouvez signaler',
        matters:['Marchés publics','Services, produits et marchés financiers et prévention du blanchiment de capitaux','Sécurité et conformité des produits','Sécurité des transports','Protection de l’environnement','Sécurité des aliments et santé animale','Santé publique','Protection des consommateurs','Protection de la vie privée et des données personnelles et sécurité des réseaux et systèmes d’information','Corruption, fraude et conflits d’intérêts','Harcèlement et discrimination en contexte professionnel'],
        garTitle:'Garanties',
        garantias:['Confidentialité du lanceur d’alerte et des tiers mentionnés dans le signalement','Possibilité de signalement anonyme','Protection contre les représailles, au titre de l’article 21 de la loi 93/2021','Signalements traités par un responsable désigné en interne, avec impartialité','Accusé de réception sous 7 jours et suivi dans un délai maximal de 3 mois'],
        comoTitle:'Comment signaler',
        comoIntro:'Deux canaux sont disponibles en parallèle. Pour préserver l’anonymat, nous recommandons le formulaire, en laissant le champ e-mail vide.',
        canal1T:'Formulaire (recommandé pour l’anonymat)',
        canal1D:'Remplissez les champs ci-dessous. Le champ e-mail est facultatif — pour rester anonyme, laissez-le vide.',
        form:{
          assunto:'Objet', categoria:'Catégorie',
          categorias:['Marchés publics','Services et marchés financiers','Sécurité des produits','Sécurité des transports','Protection de l’environnement','Santé publique','Protection des consommateurs','Protection des données','Corruption et fraude','Harcèlement ou discrimination','Autre'],
          descricao:'Description de la situation',
          evidencias:'Preuves (facultatif · PDF, DOC ou image, max. 10 Mo)',
          email:'E-mail de contact (facultatif)',
          emailHint:'Laissez vide pour rester anonyme. Si vous indiquez un e-mail, nous pourrons vous communiquer le suivi.',
          declaro:'Je déclare que les informations fournies sont véridiques et présentées de bonne foi, au titre de la loi 93/2021.',
          submit:'Soumettre le signalement',
        },
        canal2T:'E-mail direct',
        canal2D:'Vous pouvez également adresser votre communication à l’adresse e-mail dédiée du canal de signalement.',
        footnote:'Ce canal est destiné exclusivement aux signalements d’infractions au titre de la loi 93/2021. Pour toute autre question, consultez notre page <a href="{contacto}">Contact</a>.',
      },
      codigoetica: {
        title:'Code d’éthique et de conduite — Império Global',
        desc:'Code d’éthique et de conduite d’Império Global : valeurs, principes de conduite et relations avec les clients, partenaires et collaborateurs.',
        eyebrow:'Gouvernance', h1:'Code d’éthique et de conduite',
        updated:'Version 1.0 · Prochaine révision dans 12 mois', download:'Télécharger en PDF',
        sections:[
          { h:'1. Préambule', body:'<p>Le présent Code d’éthique et de conduite définit les principes et les règles de conduite qui orientent l’activité d’Império Global Telecomunicações Unipessoal, Lda. Il s’applique à tous les collaborateurs, ainsi qu’aux partenaires, fournisseurs et autres tiers agissant au nom ou pour le compte de l’entreprise.</p>' },
          { h:'2. Valeurs', body:'<p>Notre conduite repose sur trois valeurs :</p><ul><li><strong>Engagement</strong> — nous tenons nos promesses, avec responsabilité et rigueur.</li><li><strong>Confiance</strong> — nous bâtissons des relations solides par la transparence et la qualité.</li><li><strong>Innovation</strong> — nous évoluons en continu vers des solutions plus efficaces et prêtes pour l’avenir.</li></ul>' },
          { h:'3. Principes de conduite', body:'<ul><li><strong>Intégrité et honnêteté</strong> — nous agissons avec vérité et cohérence entre nos paroles et nos actes.</li><li><strong>Rigueur technique et sécurité</strong> — nous respectons les normes techniques et de sécurité au travail, en protégeant les personnes et les infrastructures.</li><li><strong>Respect sur le lieu de travail</strong> — nous adoptons une tolérance zéro envers le harcèlement et la discrimination.</li><li><strong>Confidentialité et protection des données</strong> — nous traitons les données personnelles conformément au RGPD.</li><li><strong>Prévention des conflits d’intérêts</strong> — nous déclarons et évitons les situations opposant des intérêts personnels à ceux de l’entreprise ou des clients.</li><li><strong>Concurrence loyale</strong> — nous rivalisons sur le mérite technique, dans le respect du droit de la concurrence.</li><li><strong>Anticorruption</strong> — nous n’offrons ni n’acceptons aucun avantage indu, sous quelque forme que ce soit.</li><li><strong>Durabilité environnementale</strong> — nous réduisons l’impact environnemental de nos opérations.</li></ul>' },
          { h:'4. Relation avec les clients et partenaires', body:'<p>Nous entretenons nos relations avec les opérateurs, les entreprises de travaux et les entités publiques dans la transparence, en respectant les engagements contractuels et la confidentialité des informations auxquelles nous accédons. Nous refusons toute pratique compromettant l’impartialité dans l’attribution ou l’exécution des travaux.</p>' },
          { h:'5. Relation avec les collaborateurs', body:'<p>Nous promouvons des conditions de travail sûres, le développement professionnel par la formation et la reconnaissance fondée sur le mérite. Nous rejetons toute forme de discrimination fondée sur l’origine, le genre, l’âge, les convictions ou toute autre caractéristique personnelle.</p>' },
          { h:'6. Conformité et signalement d’irrégularités', body:'<p>Le non-respect de ce Code peut être signalé, en toute confidentialité, via notre <a href="{canal}">Canal de signalement</a>, au titre de la loi 93/2021. L’entreprise garantit la protection du lanceur d’alerte contre les représailles.</p>' },
          { h:'7. Approbation et révision', body:'<p>Ce Code a été approuvé par la Direction d’Império Global. <!-- TODO: date d’approbation --> Il sera révisé périodiquement, dans un délai maximal de 12 mois, ou chaque fois que des changements légaux ou organisationnels le justifient.</p>' },
        ],
      },
      cookies: {
        title:'Politique de cookies — Império Global',
        desc:'Politique de cookies du site d’Império Global : ce que sont les cookies, ceux que nous utilisons et comment gérer votre consentement.',
        eyebrow:'RGPD', h1:'Politique de cookies',
        blocks:[
          ['Que sont les cookies','Les cookies sont de petits fichiers texte enregistrés sur votre appareil lorsque vous visitez un site. Ils permettent au site de fonctionner correctement et, avec votre consentement, d’analyser son utilisation.'],
          ['Cookies que nous utilisons','Nous utilisons des cookies essentiels, nécessaires au fonctionnement du site et à la mémorisation de vos préférences (par exemple votre choix concernant les cookies). Nous utilisons également, uniquement après votre consentement, des cookies d’analyse qui nous aident à comprendre l’utilisation du site.'],
          ['Gestion du consentement','Lors de votre première visite, un avis vous permet d’accepter ou de refuser les cookies d’analyse. Votre choix est enregistré dans votre navigateur et peut être modifié à tout moment en effaçant les données du site.'],
          ['Comment désactiver les cookies','Vous pouvez configurer votre navigateur pour bloquer ou supprimer les cookies. La désactivation des cookies essentiels peut affecter le fonctionnement du site.'],
          ['Contact','Pour toute question sur cette politique, contactez <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      termos: {
        title:'Conditions générales — Império Global',
        desc:'Conditions générales d’utilisation du site d’Império Global.',
        eyebrow:'Légal', h1:'Conditions générales',
        blocks:[
          ['Objet','Les présentes conditions régissent l’utilisation du site d’Império Global Telecomunicações Unipessoal, Lda. La navigation sur le site implique l’acceptation intégrale de ces conditions.'],
          ['Propriété intellectuelle','Les contenus du site — textes, images, logos, graphismes et code — sont la propriété d’Império Global ou de tiers en ayant autorisé l’utilisation, et sont protégés par des droits de propriété intellectuelle. Leur reproduction sans autorisation est interdite.'],
          ['Utilisation autorisée','L’utilisateur s’engage à utiliser le site de manière licite et à ne pas commettre d’actes susceptibles de nuire à son fonctionnement ou à sa sécurité.'],
          ['Limitation de responsabilité','Les informations fournies ont un caractère informatif. Império Global n’est pas responsable des dommages éventuels résultant de l’utilisation du site ou de son indisponibilité temporaire.'],
          ['Liens vers des sites tiers','Le site peut contenir des liens vers des sites tiers, sur le contenu desquels Império Global n’a aucun contrôle ni responsabilité.'],
          ['Droit applicable et juridiction','Les présentes conditions sont régies par le droit portugais. Tout litige relève des tribunaux du siège de l’entreprise, à l’exclusion de tout autre. <!-- TODO: confirmer juridiction/siège -->'],
          ['Contact','Pour tout éclaircissement, contactez <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>.'],
        ],
      },
      e404: { title:'Page introuvable — Império Global', desc:'La page que vous recherchez n’existe pas.', code:'404', h1:'Page introuvable', text:'La page que vous recherchez n’existe pas ou a été déplacée.', btn:'Retour à l’accueil' },
    },
  },
};

/* =====================================================================
   TEMPLATES
   ===================================================================== */
const logoAlt = 'Império Global';

function head(lang, page, S, up = upFor(lang), seo = null) {
  const p = S.pages[page] || {};
  const B = up;
  const title = seo ? seo.title : p.title;
  const desc = seo ? seo.desc : p.desc;
  const canonical = seo ? seo.canonical : BASE + pathFor(lang, page);
  const alt = seo ? seo.alt : LANGS.map(l => `  <link rel="alternate" hreflang="${l}" href="${BASE + pathFor(l, page)}">`).join('\n');
  const ogImageDefault = !(seo && seo.ogImage);
  const ogImage = ogImageDefault ? `${BASE}/assets/img/og-image.jpg` : seo.ogImage;
  const ogImageMeta = ogImageDefault ? `
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:alt" content="Império Global — Infraestruturas de Telecomunicações">` : '';
  const jsonld = seo && seo.schema ? `\n  <script type="application/ld+json">\n  ${seo.schema}\n  </script>` : (page === 'index' ? `
  <script type="application/ld+json">
  {"@context":"https://schema.org","@type":"Organization","name":"Império Global","legalName":"Império Global Telecomunicações Unipessoal, Lda.","foundingDate":"2017","url":"${BASE}/","logo":"${BASE}/assets/favicon/icon-512.png","description":"${S.tagline}","areaServed":["PT","BE"],"email":"administrativo@imperioglobal.eu","sameAs":[]}
  </script>` : '');
  const noindex = page === 'e404' ? '\n  <meta name="robots" content="noindex">' : '';
  return `<!doctype html>
<html lang="${S.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${desc}">${noindex}
  <link rel="canonical" href="${canonical}">
${alt}
  <link rel="alternate" hreflang="x-default" href="${BASE}/">
  <meta property="og:type" content="${seo ? 'article' : 'website'}">
  <meta property="og:locale" content="${OG_LOCALE[lang]}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">${ogImageMeta}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${ogImage}">
  <link rel="icon" href="${B}assets/favicon/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="${B}assets/favicon/icon-32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="${B}assets/favicon/icon-180.png">
  <link rel="manifest" href="${B}site.webmanifest">
  <meta name="theme-color" content="#013F80">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700&family=Inter:wght@400;500;600&display=swap">
  <link rel="stylesheet" href="${B}css/style.css">${jsonld}
</head>
<body>
  <a href="#conteudo" class="skip-link" style="position:absolute;left:-999px">${S.skip}</a>`;
}

function header(lang, page, S, up = upFor(lang), opts = {}) {
  const B = up;
  const active = opts.active || page;
  const links = ['index','sobre','servicos','areas','blog','recrutamento','contacto']
    .map(k => `          <a href="${relLinkUp(up, lang, k)}"${k === active ? ' aria-current="page"' : ''}>${S.nav[k]}</a>`)
    .join('\n');
  const langsel = opts.langsel || LANGS.map(l =>
    `<a href="${relLinkUp(up, l, page)}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`
  ).join('<span>|</span>');
  return `
  <header class="site-header">
    <div class="container nav">
      <a class="nav__logo" href="${relLinkUp(up, lang, 'index')}" aria-label="${logoAlt}">
        <img src="${B}assets/logo/imperio-oficial.png" alt="${logoAlt}" width="640" height="197">
      </a>
      <button class="nav__toggle" aria-label="${S.nav.index}" aria-expanded="false" aria-controls="menu-principal"><span></span></button>
      <div class="nav__menu" id="menu-principal">
        <nav class="nav__links" aria-label="${S.footer.nav}">
${links}
        </nav>
        <div class="lang" aria-label="idioma">${langsel}</div>
      </div>
    </div>
  </header>
  <main id="conteudo">`;
}


// LinkedIn da empresa (página oficial) — botão "Seguir" em rodapé, artigos e recrutamento.
const LINKEDIN_URL = 'https://www.linkedin.com/company/145285174/';
const LI_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>';
const LI_TXT = {
  pt: { btn:'Seguir no LinkedIn', foot:'Acompanhe as nossas obras, vagas e artigos técnicos.', art:'Gostou deste artigo? Siga a Império Global no LinkedIn e receba os próximos.', rec:'Novas vagas são publicadas primeiro no LinkedIn. Siga a página para ser o primeiro a saber.' },
  en: { btn:'Follow on LinkedIn', foot:'Follow our projects, job openings and technical articles.', art:'Enjoyed this article? Follow Império Global on LinkedIn for the next ones.', rec:'New openings are posted first on LinkedIn. Follow the page to be the first to know.' },
  fr: { btn:'Suivre sur LinkedIn', foot:'Suivez nos chantiers, nos offres d’emploi et nos articles techniques.', art:'Cet article vous a plu ? Suivez Império Global sur LinkedIn pour les prochains.', rec:'Les nouvelles offres sont publiées d’abord sur LinkedIn. Suivez la page pour être le premier informé.' },
};
const liBtn = (lang, cls = '') => `<a class="btn-linkedin ${cls}" href="${LINKEDIN_URL}" target="_blank" rel="noopener" data-track="linkedin-follow">${LI_ICON}<span>${(LI_TXT[lang]||LI_TXT.pt).btn}</span></a>`;

function footer(lang, S, up = upFor(lang)) {
  const B = up;
  return `
  </main>
  <footer class="site-footer">
    <div class="container">
      <div class="footer__grid">
        <div>
          <img class="footer__logo" src="${B}assets/logo/imperio-oficial.png" alt="${logoAlt}" width="640" height="197">
        </div>
        <div>
          <h4>${S.footer.nav}</h4>
          <a href="${relLinkUp(up,lang,'index')}">${S.nav.index}</a><br>
          <a href="${relLinkUp(up,lang,'sobre')}">${S.nav.sobre}</a><br>
          <a href="${relLinkUp(up,lang,'servicos')}">${S.nav.servicos}</a><br>
          <a href="${relLinkUp(up,lang,'areas')}">${S.nav.areas}</a><br>
          <a href="${relLinkUp(up,lang,'blog')}">${S.nav.blog}</a>
        </div>
        <div>
          <h4>${S.footer.empresa}</h4>
          <a href="${relLinkUp(up,lang,'recrutamento')}">${S.nav.recrutamento}</a><br>
          <a href="${relLinkUp(up,lang,'contacto')}">${S.nav.contacto}</a>
        </div>
        <div>
          <h4>${S.footer.gov}</h4>
          <a href="${relLinkUp(up,lang,'privacidade')}">${S.footer.privacidade}</a><br>
          <a href="${relLinkUp(up,lang,'cookies')}">${S.footer.cookies}</a><br>
          <a href="${relLinkUp(up,lang,'codigoetica')}">${S.footer.codigoetica}</a><br>
          <a href="${relLinkUp(up,lang,'canaldenuncias')}">${S.footer.canaldenuncias}</a><br>
          <a href="${relLinkUp(up,lang,'termos')}">${S.footer.termos}</a>
        </div>
        <div>
          <h4>${S.footer.contacto}</h4>
          <a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a>
        </div>
      </div>
      <!-- CERTIFICAÇÕES — aguarda confirmação do cliente.
           Slot para 3–6 selos (ISO 9001/14001/45001, Alvará IMPIC, ANACOM, EN 1090…),
           faixa horizontal, cada selo ~60px de altura em fundo branco.
           Ativar removendo os comentários e fornecendo os PNGs em /assets/certifications/.
      <div class="footer-certifications">
        <img src="${up}assets/certifications/iso-9001.png" alt="ISO 9001" height="60">
        <img src="${up}assets/certifications/iso-14001.png" alt="ISO 14001" height="60">
        <img src="${up}assets/certifications/iso-45001.png" alt="ISO 45001" height="60">
      </div>
      -->
      <div class="footer-socials">
        <p>${(LI_TXT[lang]||LI_TXT.pt).foot}</p>
        ${liBtn(lang)}
      </div>
      <div class="footer__bottom">
        <span>© <span data-year>2026</span> Império Global. ${S.footer.rights}</span>
        <span>Portugal · ${lang === 'fr' ? 'Belgique' : lang === 'en' ? 'Belgium' : 'Bélgica'}</span>
      </div>
    </div>
  </footer>
  <div class="cookies" role="dialog" aria-label="cookies">
    <p>${S.cookies.text}</p>
    <div class="cookies__actions">
      <button class="btn btn--primario" data-cookie="accept">${S.cookies.accept}</button>
      <button class="btn btn--secundario" data-cookie="reject">${S.cookies.reject}</button>
      <a href="${relLinkUp(up,lang,'privacidade')}" class="btn btn--secundario">${S.cookies.more}</a>
    </div>
  </div>
  <a class="whatsapp-float" href="#" aria-label="WhatsApp" rel="noopener">${ICON.wa}</a>
  <script src="${B}js/main.js" defer></script>
</body>
</html>`;
}

function ctaFinal(lang, S) {
  return `
    <section class="section cta-final">
      <div class="container">
        <h2 class="rv">${S.cta.title}</h2>
        <p class="lead rv" style="margin:0 auto 1.5rem">${S.cta.text}</p>
        <a href="${relLink(lang,lang,'contacto')}" class="btn btn--primario rv">${S.cta.btn}</a>
      </div>
    </section>`;
}

/* -------------------------------------------------- Corpo por página */
function bodyIndex(lang, S, up = upFor(lang)) {
  const p = S.pages.index;
  const HX = HOME_EXTRA[lang];
  const cards = S.pages.servicos.groups.filter(g => g.home).map(g => `
          <article class="svc-card rv">
            <div class="svc-card__top${g.img ? ' svc-card__top--photo' : ''}"${g.img ? ` style="background-image:url('${up}assets/img/${g.img}?${ASSET_V}')"` : ''}><span class="svc-card__icon" aria-hidden="true">${ICON[g.i]}</span></div>
            <div class="svc-card__body">
              <h3>${g.t}</h3>
              <p>${g.d}</p>
            </div>
          </article>`).join('');
  const pillars = p.pillars.map(x => `
          <div class="pillar pillar--icon rv">${x.i ? `<span class="pillar__icon" aria-hidden="true">${ICON[x.i]}</span>` : ''}<h3>${x.t}</h3><p>${x.d}</p></div>`).join('');
  // Números do hero — estáticos (valor final desde o 1.º frame; só fade-in via .rv, sem contagem)
  const heroStats = p.heroStats.map(x => `
          <div class="hero-stat"><span class="hero-stat__num">${x.v}</span><span class="hero-stat__label">${x.l}</span></div>`).join('');
  // Secção do blog na home — últimos artigos
  const blogHref = relLinkUp(up, lang, 'blog');
  const latest = ARTICLES.filter(a => a.langs[lang]).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
  const blogSection = latest.length ? `
    <section class="section section--nevoa">
      <div class="container">
        <div class="section-head">
          <div><span class="eyebrow rv">${HX.blogEyebrow}</span><h2 class="rv mb-0">${HX.blogTitle}</h2></div>
          <a href="${blogHref}" class="btn btn--secundario rv">${HX.blogAll}</a>
        </div>
        <div class="post-grid" style="margin-top:2.5rem">${latest.map(a => articleCard(lang, a, blogHref, up)).join('')}</div>
      </div>
    </section>` : '';
  // Secção Newsletter (premium)
  const nlConsent = HX.nlConsent.replace('{priv}', relLinkUp(up, lang, 'privacidade'));
  const newsletter = `
    <section class="newsletter section--x">
      <div class="container newsletter__inner">
        <span class="eyebrow rv">${HX.nlEyebrow}</span>
        <h2 class="rv">${HX.nlTitle}</h2>
        <p class="newsletter__text rv">${HX.nlText}</p>
        <!-- Newsletter via Formspree — TODO: confirmar lista/endpoint dedicado. -->
        <form class="newsletter__form rv" data-formspree method="POST" novalidate>
          <input type="hidden" name="_subject" value="Newsletter — Império Global">
          <div class="newsletter__row">
            <input id="nl-email" name="email" type="email" required placeholder="${HX.nlPlaceholder}" aria-label="${HX.nlPlaceholder}">
            <button type="submit" class="btn btn--primario">${HX.nlBtn}</button>
          </div>
          <div class="consent newsletter__consent">
            <input id="nl-consent" name="consentimento" type="checkbox" required>
            <label for="nl-consent">${nlConsent}</label>
          </div>
          <p class="form__status" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>`;
  return `
    <section class="hero hero--home">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="container hero__inner">
        <h1 class="rv">${p.heroTitle}</h1>
        <p class="hero__sub rv">${p.heroSub}</p>
        <!-- TODO: se autorizado pelo cliente (aguarda resposta da Soraia), inserir aqui a linha "Ao serviço de MEO, NOS, Vodafone e Proximus." em Archivo SemiBold 1.1rem, cor Prata Técnica (#AFC4D6). -->
        <div class="hero-stats rv" role="list" aria-label="Números da empresa">${heroStats}
        </div>
        <div class="hero__cta rv">
          <a href="${relLink(lang,lang,'contacto')}" class="btn btn--primario">${p.ctaPrimary}</a>
          <a href="${relLink(lang,lang,'servicos')}" class="btn btn--fantasma">${p.ctaSecondary}</a>
        </div>
      </div>
    </section>
    <div class="trust"><div class="container"><strong>${p.trust}</strong>
      <!-- TODO: logótipos de operadores só mediante autorização do cliente. --></div></div>
    <section class="section">
      <div class="container">
        <span class="eyebrow rv">${p.servEyebrow}</span>
        <h2 class="rv">${p.servTitle}</h2>
        <div class="svc-grid stagger" style="margin-top:2.5rem">${cards}
        </div>
        <p class="center" style="margin-top:2.5rem"><a href="${relLink(lang,lang,'servicos')}" class="btn btn--secundario">${p.servAll}</a></p>
      </div>
    </section>
    <section class="section section--escura section--x">
      <div class="container">
        <span class="eyebrow rv">${p.whyEyebrow}</span>
        <h2 class="rv">${p.whyTitle}</h2>
        <div class="grid grid--4 stagger" style="margin-top:2.5rem">${pillars}
        </div>
      </div>
    </section>${blogSection}${newsletter}
${ctaFinal(lang, S)}`;
}

// PADRÃO de hero com fotografia de fundo + texto real (HTML) alinhado ao
// container/logo — como o hero da home. Altura controlada (~60vh). Funciona
// em qualquer idioma (o texto é HTML, não está embutido na imagem).
function heroBanner(lang, up, img, eyebrow, h1, opts = {}) {
  // Banner desenhado (texto embutido) para idiomas com arte própria — cortado
  // em cima/baixo (cover) para caber na tarja, sem texto HTML por cima.
  if (opts.baked && opts.baked[lang]) {
    const pos = opts.pos ? `;background-position:${opts.pos}` : '';
    const full = opts.full ? ' hero--baked--full' : '';
    return `
    <h1 class="sr-only">${h1}</h1>
    <section class="hero hero--photo hero--baked${full}" style="background-image:url('${up}assets/img/${opts.baked[lang]}')${pos}" role="img" aria-label="${eyebrow} — ${h1}"></section>`;
  }
  // sub aceita string ou array de parágrafos (texto menos compacto, a pedido do cliente)
  const subList = Array.isArray(opts.sub) ? opts.sub : (opts.sub ? [opts.sub] : []);
  const sub = subList.map(s => `<p class="hero__sub">${s}</p>`).join('');
  const cta = opts.cta ? `<div class="hero__cta"><a href="${opts.cta.href}" class="btn btn--primario">${opts.cta.label}</a></div>` : '';
  const dark = opts.dark ? ' hero--photo--dark' : '';
  const full = opts.full ? ' hero--photo--full' : '';
  const fx = opts.fx ? ' hero--fx' : '';
  const scrim = opts.scrim ? ' hero--photo--scrim' : '';
  const cls = opts.cls ? ` ${opts.cls}` : '';
  return `
    <section class="hero hero--photo${dark}${full}${fx}${scrim}${cls}" style="background-image:url('${up}assets/img/${img}?${ASSET_V}')${opts.pos ? `;background-position:${opts.pos}` : ''}">
      <div class="container hero__inner">
        <span class="eyebrow">${eyebrow}</span>
        <h1>${h1}</h1>
        ${sub}${cta}
      </div>
    </section>`;
}

function bodySobre(lang, S, up = upFor(lang)) {
  const p = S.pages.sobre;
  const valores = p.valores.map(x => `
          <article class="card"><h3>${x.t}</h3><p>${x.d}</p></article>`).join('');
  // Imagem limpa (sem texto) + texto HTML nas fontes da marca, alinhado ao logo. Todos os idiomas.
  const hero = heroBanner(lang, up, 'sobre-bg.jpg', p.eyebrow, p.h1, { sub: p.heroSub, cta: { href: relLinkUp(up, lang, 'contacto'), label: p.heroCta } });
  return `${hero}
    <section class="section">
      <div class="container">
        <p class="lead rv">${p.intro}</p>
        <div class="grid grid--2" style="margin-top:2.5rem">
          <div class="pillar rv"><h3>${p.missaoT}</h3><p>${p.missao}</p></div>
          <div class="pillar rv"><h3>${p.visaoT}</h3><p>${p.visao}</p></div>
        </div>
      </div>
    </section>
    <section class="section section--nevoa">
      <div class="container">
        <span class="eyebrow rv">${p.valoresT}</span>
        <div class="mvv" style="margin-top:1.5rem">${valores}
        </div>
      </div>
    </section>
    <section class="section section--escura">
      <div class="container">
        <span class="eyebrow rv">${p.dadosTitle}</span>
        <div class="stats-cards" style="margin-top:2rem">${p.dados.map(x => `
          <div class="stat-card rv"><span class="hero-stat__num">${x.v}</span><span class="stat-card__label">${x.l}</span><p>${x.d}</p></div>`).join('')}
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="prose rv">
          <h2>${p.presencaTitle}</h2>
          <p>${p.presenca}</p>
        </div>
        <div class="presenca-flags rv">${['pt', 'be'].map((fl, i) => `
          <div class="presenca-flag">
            <figure class="presenca-flag__flag">${(FLAGS[fl] || '').replace('{up}', up)}</figure>
            <div class="presenca-flag__body">
              <span class="presenca-flag__role">${(S.pages.areas.roles && S.pages.areas.roles[i]) || ''}</span>
              <h3 class="presenca-flag__name">${(S.pages.areas.paises[i] && S.pages.areas.paises[i].nome) || ''}</h3>
            </div>
          </div>`).join('')}
        </div>
      </div>
    </section>${ctaFinal(lang, S)}`;
}

function bodyServicos(lang, S, up = upFor(lang)) {
  const p = S.pages.servicos;
  // Layout premium alternado (imagem + texto), cobrindo todo o âmbito do briefing.
  const rows = p.groups.map((g, idx) => `
        <article class="svc-row${idx % 2 ? ' svc-row--rev' : ''} rv">
          <div class="svc-row__media${g.img ? ' svc-row__media--photo' : ''}${g.fit === 'contain' ? ' svc-row__media--contain' : ''}"${g.img ? ` style="background-image:url('${up}assets/img/${g.img}?${ASSET_V}')"` : ''}>
            ${g.semNum ? '' : `<span class="svc-row__num" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>`}
            <span class="svc-row__icon" aria-hidden="true">${ICON[g.i]}</span>
          </div>
          <div class="svc-row__text">
            <h2>${g.t}</h2>
            <p>${g.d}</p>
          </div>
        </article>`).join('');
  return `${heroBanner(lang, up, 'servicos-bg.jpg', p.eyebrow, p.h1, { sub: p.intro })}
    <section class="section">
      <div class="container svc-rows">${rows}
      </div>
    </section>${ctaFinal(lang, S)}`;
}

function bodyAreas(lang, S, up = upFor(lang)) {
  const p = S.pages.areas;
  const paises = p.paises.map((c, i) => {
    const fl = (p.flags && p.flags[i]) || 'pt';
    return `
        <article class="area-card rv">
          <figure class="area-card__flag">
            ${(FLAGS[fl] || '').replace('{up}', up)}
            <figcaption>${fl.toUpperCase()}</figcaption>
          </figure>
          <span class="eyebrow">${(p.roles && p.roles[i]) || c.nome}</span>
          <h2>${c.nome}</h2>
        </article>`;
  }).join('');
  // pos: enquadramento deslocado para revelar Portugal (o mapa "anda" para a direita)
  return `${heroBanner(lang, up, 'areas-bg.jpg', p.eyebrow, p.h1, { sub: p.intro, scrim: true, pos: 'center 42%', cls: 'hero--areas' })}
    <section class="section">
      <div class="container">
        <div class="areas-grid">${paises}
        </div>
        <p class="areas-texto">${p.textoUnico}</p>
      </div>
    </section>${ctaFinal(lang, S)}`;
}

function field(id, label, input, req = true) {
  return `
          <div class="field">
            <label for="${id}">${label}${req ? ' <span class="req">*</span>' : ''}</label>
            ${input}
          </div>`;
}

function bodyRecrutamento(lang, S, up = upFor(lang)) {
  const p = S.pages.recrutamento; const f = p.f;
  const opts = p.areas.map(a => `<option>${a}</option>`).join('');
  const consent = p.consent.replace('{priv}', relLink(lang, lang, 'privacidade'));
  // Imagem limpa (sem texto) + texto HTML alinhado ao logo. Lado esquerdo claro → texto escuro. Todos os idiomas.
  const hero = heroBanner(lang, up, 'recrutamento-bg.jpg', p.eyebrow, p.h1, { sub: p.intro, dark: true });
  // Vagas abertas (pedido da cliente, out/2026) + JobPosting para o Google for Jobs
  const vagas = p.vagas.map((v, i) => `
          <article class="vaga rv"><span class="vaga__num" aria-hidden="true">0${i + 1}</span><h3>${v.t}</h3><p>${v.d}</p><p class="vaga__req">${v.r}</p></article>`).join('');
  const jobLd = JSON.stringify(p.vagas.map(v => ({
    '@context': 'https://schema.org', '@type': 'JobPosting', title: v.t, description: `${v.d} ${v.r}`, datePosted: '2026-10-09',
    hiringOrganization: { '@type': 'Organization', name: 'Império Global', sameAs: 'https://www.imperioglobal.eu' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'PT' } },
    directApply: true,
  })));
  return `${hero}
    <section class="section" style="background:var(--nevoa)">
      <div class="container">
        <span class="eyebrow rv">${p.eyebrow}</span>
        <h2 class="rv" style="margin:0 0 .75rem">${p.vagasTitle}</h2>
        <p class="lead rv">${p.vagasIntro}</p>
        <div class="vagas">${vagas}
        </div>
        <p class="vagas__local rv">${p.vagasLocal}</p>
        <div class="li-follow li-follow--left rv">
          <p>${(LI_TXT[lang]||LI_TXT.pt).rec}</p>
          ${liBtn(lang)}
        </div>
      </div>
      <script type="application/ld+json">${jobLd}</script>
    </section>
    <section class="section">
      <div class="container">
        <h2 class="rv" style="margin:0 0 .75rem">${p.formTitle}</h2>
        <p class="rv" style="margin:0 0 2rem;color:var(--cinza-texto)">${lang==='fr'?'Ou écrivez-nous directement à':lang==='en'?'Or email us directly at':'Ou escreva-nos diretamente para'} <a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a>.</p>
        <!-- Formulários: entrega atual em evoluzesuporte@gmail.com (teste). PENDENTE: mudar Contacto->administrativo@ e Recrutamento->rh@ após validação do cliente. -->
        <form class="form rv" data-formspree method="POST" enctype="multipart/form-data" novalidate>
          <input type="hidden" name="_subject" value="${p.mailSubject}">
          <input type="hidden" name="_autoresponse" value="${p.mailAuto}">
          <input type="hidden" name="_template" value="table">
          <input type="hidden" name="_captcha" value="false">
          <input type="hidden" name="Formulário" value="${p.h1}">
          <div class="form__row">
            ${field('r-nome', f.nome, '<input id="r-nome" name="Nome" type="text" required autocomplete="name">')}
            ${field('r-email', f.email, '<input id="r-email" name="Email" type="email" required autocomplete="email">')}
          </div>
          <div class="form__row">
            ${field('r-tel', f.telefone, '<input id="r-tel" name="Telefone" type="tel" autocomplete="tel">', false)}
            ${field('r-area', f.area, `<select id="r-area" name="Área de interesse">${opts}</select>`, false)}
          </div>
          ${field('r-msg', f.msg, '<textarea id="r-msg" name="Mensagem"></textarea>', false)}
          ${field('r-cv', f.cv, '<input id="r-cv" name="Currículo" type="file" accept=".pdf,.doc,.docx">', false)}
          <div class="consent">
            <input id="r-consent" name="Consentimento" type="checkbox" required value="Sim, li e aceito a Política de Privacidade">
            <label for="r-consent" style="color:inherit;font-weight:400">${consent}</label>
          </div>
          <div><button type="submit" class="btn btn--primario">${f.submit}</button></div>
          <p class="form__status" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>`;
}

function bodyContacto(lang, S, up = upFor(lang)) {
  const p = S.pages.contacto; const f = p.f;
  const opts = p.assuntos.map(a => `<option>${a}</option>`).join('');
  const consent = p.consent.replace('{priv}', relLink(lang, lang, 'privacidade'));
  return `${heroBanner(lang, up, 'contacto-bg.jpg', p.eyebrow, p.h1, { sub: p.intro })}
    <section class="section">
      <div class="container">
        <div class="grid grid--2" style="margin-top:0;align-items:start">
          <div class="rv">
            <h2 style="margin-bottom:1.5rem">${p.formTitle}</h2>
            <form class="form" data-formspree method="POST" novalidate>
              <input type="hidden" name="_subject" value="${p.mailSubject}">
              <input type="hidden" name="_autoresponse" value="${p.mailAuto}">
              <input type="hidden" name="_template" value="table">
              <input type="hidden" name="_captcha" value="false">
          <input type="hidden" name="Formulário" value="${p.h1}">
              <div class="form__row">
                ${field('c-nome', f.nome, '<input id="c-nome" name="Nome" type="text" required autocomplete="name">')}
                ${field('c-empresa', f.empresa, '<input id="c-empresa" name="Empresa" type="text" autocomplete="organization">', false)}
              </div>
              <div class="form__row">
                ${field('c-email', f.email, '<input id="c-email" name="Email" type="email" required autocomplete="email">')}
                ${field('c-tel', f.telefone, '<input id="c-tel" name="Telefone" type="tel" autocomplete="tel">', false)}
              </div>
              ${field('c-assunto', f.assunto, `<select id="c-assunto" name="Assunto">${opts}</select>`, false)}
              ${field('c-msg', f.msg, '<textarea id="c-msg" name="Mensagem" required></textarea>')}
              <div class="consent">
                <input id="c-consent" name="Consentimento" type="checkbox" required value="Sim, li e aceito a Política de Privacidade">
                <label for="c-consent" style="color:inherit;font-weight:400">${consent}</label>
              </div>
              <div><button type="submit" class="btn btn--primario">${f.submit}</button></div>
              <p class="form__status" role="status" aria-live="polite"></p>
            </form>
          </div>
          <div class="rv">
            <h2 style="margin-bottom:1.5rem">${p.infoTitle}</h2>
            <div class="contact-block">
              <div class="contact-item">${ICON.mail}<div><strong>Email</strong><a href="mailto:${p.email}">${p.email}</a></div></div>
              <div class="contact-item">${ICON.mail}<div><strong>${lang==='fr'?'Ressources humaines':lang==='en'?'Human Resources':'Recursos Humanos'}</strong><a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a></div></div>
              <div class="contact-item">${ICON.phone}<div><strong>${f.telefone}</strong><a href="tel:${p.phone.replace(/\s/g, '')}">${p.phone}</a>${p.phone2 ? `<br><a href="tel:${p.phone2.replace(/\s/g, '')}">${p.phone2}</a>` : ''}</div></div>
              <div class="contact-item">${ICON.pin}<div><strong>${lang==='fr'?'Adresse':lang==='en'?'Address':'Morada'}</strong><a href="https://maps.google.com/?q=Rua+do+Troviscal+716,+2380-226+Bugalhos,+Alcanena" target="_blank" rel="noopener">${p.morada}</a></div></div>
            </div>
            <div class="contact-map" style="margin-top:1.5rem">
              <iframe title="Mapa — Império Global, Alcanena" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Rua%20do%20Troviscal%20716%2C%202380-226%20Bugalhos%2C%20Alcanena&output=embed"></iframe>
              <a class="contact-map__lock" href="https://maps.google.com/?q=Rua+do+Troviscal+716,+2380-226+Bugalhos,+Alcanena" target="_blank" rel="noopener" aria-label="${lang==='fr'?'Ouvrir dans Google Maps':lang==='en'?'Open in Google Maps':'Abrir no Google Maps'}"></a>
              <span class="contact-map__pin" aria-hidden="true"><img src="${up}assets/logo/imperio-oficial.png" alt="" width="640" height="197" loading="lazy"></span>
            </div>
          </div>
        </div>
      </div>
    </section>`;
}

// Builder genérico de página de prosa (privacidade, cookies, termos)
function bodyProse(lang, S, key) {
  const p = S.pages[key];
  const blocks = p.blocks.map(([h, t]) => `
        <h2>${h}</h2>\n        <p>${t}</p>`).join('');
  return `
    <section class="hero" style="padding-block:clamp(56px,9vw,110px)">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="container hero__inner"><span class="eyebrow">${p.eyebrow}</span><h1>${p.h1}</h1></div>
    </section>
    <section class="section">
      <div class="container prose">${blocks}
      </div>
    </section>`;
}

// Canal de Denúncias (Lei 93/2021) — página institucional com formulário confidencial
function bodyCanal(lang, S) {
  const p = S.pages.canaldenuncias; const f = p.form;
  const matters = p.matters.map(m => `<li>${m}</li>`).join('');
  const gar = p.garantias.map(g => `<li>${g}</li>`).join('');
  const cats = f.categorias.map(c => `<option>${c}</option>`).join('');
  return `
    <section class="hero" style="padding-block:clamp(56px,9vw,110px)">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="container hero__inner"><span class="eyebrow">${p.eyebrow}</span><h1>${p.h1}</h1></div>
    </section>
    <section class="section">
      <div class="container prose">
        <p class="lead">${p.intro}</p>
        <h2>${p.matTitle}</h2>
        <ul>${matters}</ul>
        <h2>${p.garTitle}</h2>
        <ul>${gar}</ul>
      </div>
    </section>
    <section class="section section--nevoa">
      <div class="container">
        <h2 class="rv">${p.comoTitle}</h2>
        <p class="lead rv" style="margin-bottom:2rem">${p.comoIntro}</p>
        <div class="grid grid--2" style="align-items:start">
          <div class="rv">
            <h3 style="margin-bottom:.75rem">${p.canal1T}</h3>
            <p style="color:var(--cinza-texto);margin-bottom:1.25rem">${p.canal1D}</p>
            <!-- Formspree: endpoint dedicado. TODO: confirmar o email denuncias@imperioglobal.eu com o cliente. -->
            <form class="form" data-formspree method="POST" enctype="multipart/form-data" novalidate>
              ${field('d-assunto', f.assunto, '<input id="d-assunto" name="assunto" type="text" required>')}
              ${field('d-cat', f.categoria, `<select id="d-cat" name="categoria">${cats}</select>`, false)}
              ${field('d-desc', f.descricao, '<textarea id="d-desc" name="descricao" required></textarea>')}
              ${field('d-file', f.evidencias, '<input id="d-file" name="evidencias" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" data-maxmb="10">', false)}
              ${field('d-email', f.email, '<input id="d-email" name="email" type="email" autocomplete="email">', false)}
              <p style="font-size:.85rem;color:var(--cinza-texto);margin:-.4rem 0 0">${f.emailHint}</p>
              <div class="consent">
                <input id="d-consent" name="declaracao" type="checkbox" required>
                <label for="d-consent" style="color:inherit;font-weight:400">${f.declaro}</label>
              </div>
              <div><button type="submit" class="btn btn--primario">${f.submit}</button></div>
              <p class="form__status" role="status" aria-live="polite"></p>
            </form>
          </div>
          <div class="rv">
            <h3 style="margin-bottom:.75rem">${p.canal2T}</h3>
            <p style="color:var(--cinza-texto);margin-bottom:1.25rem">${p.canal2D}</p>
            <div class="contact-block">
              <div class="contact-item">${ICON.mail}<div><strong>Email</strong><a href="mailto:administrativo@imperioglobal.eu">administrativo@imperioglobal.eu</a></div></div>
            </div>
          </div>
        </div>
        <p style="font-size:.9rem;color:var(--cinza-texto);margin-top:2rem;max-width:72ch">${p.footnote.replace('{contacto}', relLink(lang, lang, 'contacto'))}</p>
      </div>
    </section>`;
}

// Código de Ética e Conduta — HTML + botão de download (window.print) com estilos de impressão
function bodyCodigo(lang, S) {
  const p = S.pages.codigoetica;
  const secs = p.sections.map(s => `
        <h2>${s.h}</h2>
        ${s.body}`).join('').replace(/{canal}/g, relLink(lang, lang, 'canaldenuncias'));
  return `
    <section class="hero" style="padding-block:clamp(56px,9vw,110px)">
      <div class="hero__pattern" aria-hidden="true"></div>
      <div class="container hero__inner">
        <span class="eyebrow">${p.eyebrow}</span><h1>${p.h1}</h1>
        <p style="color:var(--prata-tecnica);margin:.75rem 0 0">${p.updated}</p>
      </div>
    </section>
    <section class="section">
      <div class="container prose codigo-doc">
        <p class="no-print" style="margin-bottom:2rem"><button type="button" class="btn btn--secundario" onclick="window.print()">${p.download}</button></p>
        ${secs}
      </div>
    </section>`;
}

function body404(lang, S) {
  const p = S.pages.e404;
  return `
    <section class="erro">
      <div class="code">${p.code}</div>
      <h1>${p.h1}</h1>
      <p class="lead" style="margin:1rem auto 2rem">${p.text}</p>
      <a href="${relLink(lang,lang,'index')}" class="btn btn--primario">${p.btn}</a>
    </section>`;
}

const BODY = {
  index: bodyIndex, sobre: bodySobre, servicos: bodyServicos, areas: bodyAreas,
  recrutamento: bodyRecrutamento, contacto: bodyContacto,
  privacidade: (l, S) => bodyProse(l, S, 'privacidade'),
  cookies: (l, S) => bodyProse(l, S, 'cookies'),
  termos: (l, S) => bodyProse(l, S, 'termos'),
  canaldenuncias: bodyCanal, codigoetica: bodyCodigo,
  blog: bodyBlogIndex,
  e404: body404,
};

/* =====================================================================
   BLOG — categorias, artigos, helpers e templates
   Para acrescentar um artigo: adicionar um objeto a ARTICLES (ver README).
   ===================================================================== */
const CATEGORIES = {
  pt: { fibra:'Fibra Ótica', construcao:'Construção de Redes', manutencao:'Manutenção e Operação', regulamentacao:'Regulamentação', casos:'Casos e Projetos', insights:'Insights do Setor', projeto:'Projeto e Qualidade' },
  en: { fibra:'Optical Fibre', construcao:'Network Construction', manutencao:'Maintenance & Operation', regulamentacao:'Regulation', casos:'Cases & Projects', insights:'Industry Insights', projeto:'Design & Quality' },
  fr: { fibra:'Fibre optique', construcao:'Construction de réseaux', manutencao:'Maintenance et exploitation', regulamentacao:'Réglementation', casos:'Cas et projets', insights:'Perspectives du secteur', projeto:'Conception et qualité' },
};
const BLOG_UI = {
  pt: { metaTitle:'Blog — Perspetivas técnicas | Império Global', metaDesc:'Análises, boas práticas e perspetivas sobre construção, expansão e manutenção de infraestruturas de telecomunicações.', eyebrow:'Blog', h1:'Perspetivas técnicas', lead:'Análises, boas práticas e perspetivas sobre construção, expansão e manutenção de infraestruturas de telecomunicações.', all:'Todas', min:'min de leitura', by:'Por', toc:'Neste artigo', related:'Artigos relacionados', ctaTitle:'Precisa de apoio técnico para o seu projeto?', ctaBtn:'Fale connosco', author:'Equipa Império Global', empty:'Sem artigos nesta categoria.' },
  en: { metaTitle:'Blog — Technical insights | Império Global', metaDesc:'Analysis, best practices and perspectives on the construction, expansion and maintenance of telecommunications infrastructure.', eyebrow:'Blog', h1:'Technical insights', lead:'Analysis, best practices and perspectives on the construction, expansion and maintenance of telecommunications infrastructure.', all:'All', min:'min read', by:'By', toc:'In this article', related:'Related articles', ctaTitle:'Need technical support for your project?', ctaBtn:'Contact us', author:'Império Global Team', empty:'No articles in this category.' },
  fr: { metaTitle:'Blog — Perspectives techniques | Império Global', metaDesc:"Analyses, bonnes pratiques et perspectives sur la construction, l'expansion et la maintenance d'infrastructures de télécommunications.", eyebrow:'Blog', h1:'Perspectives techniques', lead:"Analyses, bonnes pratiques et perspectives sur la construction, l'expansion et la maintenance d'infrastructures de télécommunications.", all:'Toutes', min:'min de lecture', by:'Par', toc:'Dans cet article', related:'Articles liés', ctaTitle:'Besoin d’un appui technique pour votre projet ?', ctaBtn:'Contactez-nous', author:'Équipe Império Global', empty:'Aucun article dans cette catégorie.' },
};
// Meta da página índice do blog (programático, para o head genérico)
for (const l of LANGS) {
  STRINGS[l].pages.blog = { title: BLOG_UI[l].metaTitle, desc: BLOG_UI[l].metaDesc };
}

// Textos da Home: secção do blog + newsletter
const HOME_EXTRA = {
  pt: { blogEyebrow:'Insights', blogTitle:'Do nosso blog', blogAll:'Ver o blog',
    nlEyebrow:'Newsletter', nlTitle:'Um artigo técnico por mês. Sem ruído.',
    nlText:'Receba as nossas análises sobre construção, expansão e manutenção de infraestruturas de telecomunicações. Um email por mês — cancele quando quiser.',
    nlPlaceholder:'O seu email profissional', nlBtn:'Subscrever',
    nlConsent:'Autorizo o envio da newsletter e li a <a href="{priv}">Política de Privacidade</a>.' },
  en: { blogEyebrow:'Insights', blogTitle:'From our blog', blogAll:'Visit the blog',
    nlEyebrow:'Newsletter', nlTitle:'One technical article a month. No noise.',
    nlText:'Get our analysis on the construction, expansion and maintenance of telecommunications infrastructure. One email a month — unsubscribe anytime.',
    nlPlaceholder:'Your work email', nlBtn:'Subscribe',
    nlConsent:'I agree to receive the newsletter and have read the <a href="{priv}">Privacy Policy</a>.' },
  fr: { blogEyebrow:'Perspectives', blogTitle:'Notre blog', blogAll:'Voir le blog',
    nlEyebrow:'Newsletter', nlTitle:'Un article technique par mois. Sans bruit.',
    nlText:'Recevez nos analyses sur la construction, l’expansion et la maintenance d’infrastructures de télécommunications. Un e-mail par mois — désabonnement à tout moment.',
    nlPlaceholder:'Votre e-mail professionnel', nlBtn:'S’abonner',
    nlConsent:'J’accepte de recevoir la newsletter et j’ai lu la <a href="{priv}">Politique de confidentialité</a>.' },
};

const articleUrl = (lang, art) => (lang === 'pt' ? `/blog/${art.slug}.html` : `/${lang}/blog/${art.slug}.html`);
const stripTags = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const readingTime = (html) => Math.max(1, Math.round(stripTags(html).split(' ').length / 200));
// Índice "Neste artigo" derivado dos <h2 id="…"> do corpo
const tocFromBody = (html) => [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map(m => ({ id: m[1], t: m[2].replace(/<[^>]+>/g, '') }));

// Seletor de idioma para artigos: aponta para a tradução se existir, senão para o índice do blog
function articleLangSel(lang, art, up) {
  return LANGS.map(l => {
    const href = art.langs[l] ? `${art.slug}.html` : relLinkUp(up, l, 'blog');
    // se estamos noutra pasta de idioma, o slug simples só serve para o próprio idioma
    const realHref = (l === lang) ? `${art.slug}.html` : (art.langs[l] ? relLinkUp(up, l, 'blog') + `${art.slug}.html` : relLinkUp(up, l, 'blog'));
    return `<a href="${realHref}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`;
  }).join('<span>|</span>');
}

function articleCard(lang, art, hrefPrefix = '', assetUp = '') {
  const a = art.langs[lang]; if (!a) return '';
  const cat = CATEGORIES[lang][art.cat] || art.cat;
  const rt = readingTime(a.body);
  const href = `${hrefPrefix}${art.slug}.html`;
  const hasCover = !!art.cover;
  const coverStyle = hasCover ? ` style="background-image:url('${assetUp}assets/img/blog/${art.cover}')"` : '';
  return `
        <article class="post-card" data-cat="${art.cat}">
          <a href="${href}" class="post-card__thumb${hasCover ? ' post-card__thumb--img' : ''}"${coverStyle} aria-hidden="true" tabindex="-1"><span>${cat}</span></a>
          <div class="post-card__body">
            <span class="badge">${cat}</span>
            <h3><a href="${href}">${a.title}</a></h3>
            <p>${a.excerpt}</p>
            <div class="post-card__meta">${fmtDate(lang, art.date)} · ${rt} ${BLOG_UI[lang].min}</div>
          </div>
        </article>`;
}

function bodyBlogIndex(lang, S, up) {
  const ui = BLOG_UI[lang];
  const arts = ARTICLES.filter(a => a.langs[lang]).sort((a, b) => (a.date < b.date ? 1 : -1));
  const cats = [...new Set(arts.map(a => a.cat))];
  const filters = `<button class="chip is-active" data-filter="all">${ui.all}</button>` +
    cats.map(c => `<button class="chip" data-filter="${c}">${CATEGORIES[lang][c]}</button>`).join('');
  const cards = arts.map(a => articleCard(lang, a, '', up)).join('') || `<p>${ui.empty}</p>`;
  return `${heroBanner(lang, up, 'blog-bg.jpg', ui.eyebrow, ui.h1, { sub: ui.lead, scrim: true })}
    <section class="section">
      <div class="container">
        <div class="chips" role="group" aria-label="Filtro por categoria">${filters}</div>
        <div class="post-grid" style="margin-top:2rem">${cards}
        </div>
      </div>
    </section>`;
}

function headArticle(lang, art, S, up) {
  const a = art.langs[lang];
  const canonical = BASE + articleUrl(lang, art);
  const avail = LANGS.filter(l => art.langs[l]);
  const alt = avail.map(l => `  <link rel="alternate" hreflang="${l}" href="${BASE + articleUrl(l, art)}">`).join('\n');
  const rt = readingTime(a.body);
  const ogImg = `${BASE}/assets/img/blog/${art.cover || art.slug + '-og.png'}`;
  const article = `{"@context":"https://schema.org","@type":"Article","headline":${JSON.stringify(a.title)},"description":${JSON.stringify(a.desc)},"inLanguage":"${lang}","datePublished":"${art.date}","author":{"@type":"Organization","name":"Império Global"},"publisher":{"@type":"Organization","name":"Império Global","logo":{"@type":"ImageObject","url":"${BASE}/assets/favicon/icon-512.png"}},"mainEntityOfPage":"${canonical}","image":"${ogImg}","timeRequired":"PT${rt}M"}`;
  // FAQPage (AEO) quando o artigo define perguntas frequentes
  const faq = a.faq && a.faq.length ? JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: a.faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) }) : '';
  const schema = faq ? `[${article},${faq}]` : article;
  return head(lang, 'blog', S, up, {
    title: `${a.title} — Império Global`, desc: a.desc, canonical, alt,
    ogImage: ogImg, schema,
  });
}

function bodyArticle(lang, art, S, up) {
  const a = art.langs[lang]; const ui = BLOG_UI[lang];
  const cat = CATEGORIES[lang][art.cat] || art.cat;
  const rt = readingTime(a.body);
  const toc = tocFromBody(a.body);
  const tocHtml = toc.length ? `
        <nav class="toc" aria-label="${ui.toc}">
          <strong>${ui.toc}</strong>
          <ul>${toc.map(x => `<li><a href="#${x.id}">${x.t}</a></li>`).join('')}</ul>
        </nav>` : '';
  // relacionados: mesma categoria, outros idiomas presentes
  let related = ARTICLES.filter(x => x.slug !== art.slug && x.cat === art.cat && x.langs[lang]).slice(0, 3);
  if (!related.length) related = ARTICLES.filter(x => x.slug !== art.slug && x.langs[lang]).sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, 2);
  const relHtml = related.length ? `
    <section class="section section--nevoa">
      <div class="container">
        <h2 style="margin-bottom:1.5rem">${ui.related}</h2>
        <div class="post-grid">${related.map(r => articleCard(lang, r, '', up)).join('')}</div>
      </div>
    </section>` : '';
  const hero = art.cover ? `
    <h1 class="sr-only">${a.title}</h1>
    <section class="section article-lead">
      <div class="container">
        <a class="article-back" href="${relLinkUp(up, lang, 'blog')}">← ${S.nav.blog}</a>
        <figure class="article-cover">
          <img src="${up}assets/img/blog/${art.cover}" alt="${a.title}" width="${art.coverW || 1536}" height="${art.coverH || 1024}" loading="eager" fetchpriority="high">
        </figure>
        <p class="article-meta article-lead__meta"><span class="badge">${cat}</span>${ui.by} ${ui.author} · ${fmtDate(lang, art.date)} · ${rt} ${ui.min}</p>
      </div>
    </section>` : `
    <section class="hero" style="padding-block:clamp(48px,8vw,88px)">
      <div class="container hero__inner" style="max-width:820px">
        <span class="eyebrow">${cat}</span>
        <h1 style="font-size:clamp(1.8rem,4.5vw,2.5rem)">${a.title}</h1>
        <p class="article-meta">${ui.by} ${ui.author} · ${fmtDate(lang, art.date)} · ${rt} ${ui.min}</p>
      </div>
    </section>`;
  return `${hero}
    <section class="section" style="padding-top:clamp(24px,4vw,40px)">
      <div class="container">
        <div class="article">
          ${tocHtml}
          <div class="article__body">${a.body}</div>
          <div class="article-cta">
            <h2>${ui.ctaTitle}</h2>
            <a href="${relLinkUp(up, lang, 'contacto')}" class="btn btn--primario">${ui.ctaBtn}</a>
          </div>
          <div class="li-follow">
            <p>${(LI_TXT[lang]||LI_TXT.pt).art}</p>
            ${liBtn(lang)}
          </div>
        </div>
      </div>
    </section>${relHtml}`;
}

// Datas formatadas por idioma (sem Date.now — recebe string ISO "YYYY-MM-DD")
function fmtDate(lang, iso) {
  const [y, m, d] = iso.split('-');
  const meses = {
    pt: ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    fr: ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
  };
  const mes = meses[lang][parseInt(m, 10) - 1];
  return lang === 'en' ? `${mes} ${parseInt(d, 10)}, ${y}` : `${parseInt(d, 10)} de ${mes} de ${y}`;
}

const ALL_ARTICLES = [
  {
    slug: 'telas-finais-as-built-rede-fibra',
    cat: 'projeto',
    date: '2026-12-23',
    cover: 'telas-finais-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Telas finais e as-built: a documentação que fecha uma obra de fibra',
        desc: 'O que são as telas finais (as-built) de uma rede de fibra ótica, o que devem conter, porque o operador as exige e os erros que atrasam a aceitação.',
        excerpt: 'A rede está construída, medida e a funcionar. A obra só fecha quando o papel diz exatamente o mesmo que o terreno.',
        faq: [
          { q:'O que são telas finais numa obra de telecomunicações?', a:'São os desenhos e registos da rede tal como foi efetivamente construída (as-built), e não como estava previsto no projeto. Mostram o traçado real, as caixas, os cabos, as fusões e as medições, e são a base para a aceitação da obra e para toda a manutenção futura.' },
          { q:'Qual a diferença entre o projeto e as telas finais?', a:'O projeto descreve o que se pretende construir. As telas finais registam o que foi construído, incluindo os desvios que surgiram em obra: uma conduta obstruída que obrigou a mudar o traçado, uma caixa que mudou de posição ou um cabo com outra capacidade.' },
          { q:'Porque é que o operador exige as telas finais?', a:'Porque é com elas que vai operar a rede durante anos. Sem registos fiéis, cada avaria ou ampliação começa com trabalho de descoberta no terreno, mais lento e mais caro. Por isso a entrega da documentação costuma ser condição para aceitar e faturar a obra.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>As telas finais (as-built) registam a rede tal como foi construída, não como estava no projeto.</li>
<li>Incluem traçado real, caixas, cabos, mapas de fusões e relatórios de medição.</li>
<li>São o que o operador usa para aceitar a obra e para manter a rede durante anos.</li>
<li>Fazem-se durante a obra, não no fim: o que não se regista no dia perde-se.</li>
</ul></div>

<p class="lead">Uma rede de fibra pode estar construída, medida e a funcionar e, mesmo assim, a obra não estar fechada. Falta a parte que ninguém vê no terreno: a documentação. As telas finais — ou as-built — são o registo fiel do que foi construído, e é com elas que o operador aceita a obra e trabalha a rede durante as décadas seguintes.</p>

<h2 id="o-que-sao">O que são as telas finais</h2>
<p>O <a href="survey-projeto-redes-ftth.html">projeto</a> descreve o que se pretende construir. Em obra, a realidade obriga quase sempre a ajustes: uma conduta obstruída, um apoio sem capacidade, uma caixa que tem de mudar de posição. As telas finais registam a rede depois desses ajustes, exatamente como ficou. Se o projeto é a intenção, o as-built é o facto.</p>

<h2 id="conteudo">O que devem conter</h2>
<ul>
<li><strong>Traçado real</strong> — por onde passa cada cabo, em conduta, em apoios ou em fachada, com as distâncias medidas.</li>
<li><strong>Infraestrutura</strong> — câmaras, apoios, armários e <a href="caixa-de-juncao-fibra-otica.html">caixas de junção</a>, com localização e identificação.</li>
<li><strong>Cabos</strong> — tipo, capacidade em fibras e comprimento de cada troço.</li>
<li><strong>Mapa de fusões</strong> — que fibra liga a que fibra em cada caixa, incluindo os <a href="divisores-oticos-rede-ftth.html">divisores óticos</a> e as suas saídas.</li>
<li><strong>Medições</strong> — relatórios de <a href="otdr-como-ler-relatorio.html">OTDR</a> e de medidor de potência, comparados com o <a href="orcamento-de-perdas-fibra-otica.html">orçamento de perdas</a>.</li>
<li><strong>Fotografias</strong> — das caixas abertas e arrumadas, antes de fechar.</li>
</ul>

<blockquote>Uma avaria numa rede bem documentada resolve-se no escritório antes de chegar ao terreno. Numa rede sem registos, começa com uma caça ao tesouro.</blockquote>

<h2 id="porque">Porque o operador as exige</h2>
<p>É com as telas finais que o operador planeia ampliações, localiza avarias e responde a pedidos de novos clientes. Um registo errado — uma fibra trocada no mapa, uma caixa fora do sítio — transforma uma intervenção de uma hora num dia de trabalho. Por isso a entrega da documentação completa é, em regra, condição para a aceitação e para a faturação da obra.</p>

<h2 id="erros">Os erros que mais atrasam a aceitação</h2>
<ul>
<li>Deixar a documentação para o fim da obra e reconstruí-la de memória.</li>
<li>Entregar o projeto original como se fosse o as-built, sem os desvios.</li>
<li>Mapas de fusões que não batem com as medições.</li>
<li>Identificação das caixas e dos cabos no terreno diferente da que está nos desenhos.</li>
<li>Medições sem data, sem identificação do troço ou sem os limiares de aceitação.</li>
</ul>

<h2 id="boas-praticas">Como fazer bem</h2>
<p>A regra é simples: regista-se no dia em que se faz. As equipas de terreno anotam desvios, fotografam as caixas e guardam as medições à medida que avançam, e a equipa técnica consolida tudo num formato que o operador consiga carregar nos seus sistemas. No fim, as telas finais são uma revisão, não uma reconstrução.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>O que são telas finais numa obra de telecomunicações?</h3>
<p>São os desenhos e registos da rede tal como foi efetivamente construída (as-built), e não como estava previsto no projeto. Mostram o traçado real, as caixas, os cabos, as fusões e as medições, e são a base para a aceitação da obra e para toda a manutenção futura.</p>
<h3>Qual a diferença entre o projeto e as telas finais?</h3>
<p>O projeto descreve o que se pretende construir. As telas finais registam o que foi construído, incluindo os desvios que surgiram em obra: uma conduta obstruída que obrigou a mudar o traçado, uma caixa que mudou de posição ou um cabo com outra capacidade.</p>
<h3>Porque é que o operador exige as telas finais?</h3>
<p>Porque é com elas que vai operar a rede durante anos. Sem registos fiéis, cada avaria ou ampliação começa com trabalho de descoberta no terreno, mais lento e mais caro. Por isso a entrega da documentação costuma ser condição para aceitar e faturar a obra.</p>

<h2 id="conclusao">Conclusão</h2>
<p>A qualidade de uma obra de fibra não se mede só no dia da entrega, mas em cada intervenção que vem depois. Telas finais fiéis são o que torna essas intervenções rápidas e baratas — e são, muitas vezes, o último passo antes de a obra ser aceite.</p>
<p>A Império Global constrói, expande e mantém redes de fibra ótica em Portugal e na Bélgica, com medição e documentação em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="manutencao-corretiva-fibra-otica.html">Manutenção corretiva de redes de fibra ótica</a>.</p>
`,
      },
    },
  },
  {
    slug: 'tecnico-telecomunicacoes-o-que-faz',
    cat: 'construcao',
    date: '2026-12-21',
    cover: 'tecnico-telecom-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Técnico de telecomunicações: o que faz e como começar na fibra ótica',
        desc: 'O dia a dia de um técnico de telecomunicações em redes de fibra ótica e cobre, as funções numa obra e como começar, com ou sem experiência.',
        excerpt: 'Fusões, medições, caixas e cabos: como é o trabalho numa equipa de redes de telecomunicações e como se entra na área.',
        faq: [
          { q:'É preciso experiência para trabalhar em telecomunicações?', a:'Não para todas as funções. Há funções de entrada, como auxiliar de telecomunicações, em que se aprende no terreno com uma equipa experiente. Funções como técnico de fusões ou de medição pedem experiência ou formação específica, que muitas vezes se ganha precisamente a partir dessas funções de entrada.' },
          { q:'O que faz um técnico de fibra ótica?', a:'Instala e liga cabos de fibra, faz fusões, arruma as fibras nas caixas de junção, mede as ligações com OTDR e medidor de potência e regista o trabalho feito. Em manutenção, localiza e repara avarias na rede.' },
          { q:'Como me candidato a uma vaga na Império Global?', a:'Através da página de recrutamento do site, onde estão as funções abertas e o formulário de candidatura, ou por email para rh@imperioglobal.eu.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>Uma rede de telecomunicações é construída por equipas com funções diferentes: construção civil, instalação de cabos, fusões, medição e documentação.</li>
<li>Há funções de entrada, sem experiência, em que se aprende no terreno.</li>
<li>Com o tempo, um auxiliar pode evoluir para técnico de fusões, de medição ou chefe de equipa.</li>
<li>A Império Global tem vagas abertas em Portugal — <a href="../recrutamento.html">veja aqui</a>.</li>
</ul></div>

<p class="lead">Quando alguém liga a internet por fibra em casa, raramente pensa em quem levou essa fibra até lá. Por trás de cada ligação há equipas que abrem valas, instalam condutas, puxam cabos, fazem fusões e medem cada troço. É um trabalho técnico, feito ao ar livre, com resultados que se veem — e uma área com procura constante de pessoas.</p>

<h2 id="funcoes">As funções numa obra de redes</h2>
<ul>
<li><strong>Auxiliar de construção civil</strong> — abertura de valas, instalação de condutas e câmaras, reposição de pavimentos.</li>
<li><strong>Manobrador de máquinas</strong> — operação de retroescavadoras e outros equipamentos de obra.</li>
<li><strong>Auxiliar de telecomunicações</strong> — apoio à instalação de cabos em conduta, em apoios e em fachada.</li>
<li><strong>Técnico de telecomunicações</strong> — <a href="fusao-fibra-otica.html">fusões</a>, montagem de <a href="caixa-de-juncao-fibra-otica.html">caixas de junção</a>, ligações em fibra e cobre.</li>
<li><strong>Técnico de medição</strong> — ensaios com <a href="otdr-como-ler-relatorio.html">OTDR</a> e medidor de potência, e registo dos resultados.</li>
</ul>

<h2 id="dia-a-dia">Como é o dia a dia</h2>
<p>O dia começa com a equipa a saber onde vai trabalhar e o que tem de entregar: um troço de cabo, um conjunto de caixas, as ligações de uma rua. O trabalho é feito no exterior, em equipa, e com procedimentos de segurança claros — trabalho em altura, em câmaras e junto à via pública. No fim, o que foi feito é medido e registado, para que a rede possa ser aceite pelo operador.</p>

<blockquote>Quem entra como auxiliar aprende o ofício ao lado de quem já o domina. É assim que se formam os técnicos de amanhã.</blockquote>

<h2 id="competencias">O que conta para começar</h2>
<ul>
<li>Vontade de aprender e de trabalhar em equipa.</li>
<li>Gosto por trabalho prático e ao ar livre.</li>
<li>Rigor: numa fibra, um passo mal feito nota-se na medição.</li>
<li>Para algumas funções, carta de condução (e, para manobradores, carta de pesados).</li>
</ul>

<h2 id="evolucao">Como se evolui</h2>
<p>Muitos técnicos começaram como auxiliares. Com tempo de terreno e formação, passa-se para fusões, depois para medição e, para quem tem perfil, para chefe de equipa ou de obra. É uma área em que a experiência acumulada vale — e em que há trabalho em Portugal e noutros países da Europa.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>É preciso experiência para trabalhar em telecomunicações?</h3>
<p>Não para todas as funções. Há funções de entrada, como auxiliar de telecomunicações, em que se aprende no terreno com uma equipa experiente. Funções como técnico de fusões ou de medição pedem experiência ou formação específica, que muitas vezes se ganha precisamente a partir dessas funções de entrada.</p>
<h3>O que faz um técnico de fibra ótica?</h3>
<p>Instala e liga cabos de fibra, faz fusões, arruma as fibras nas caixas de junção, mede as ligações com OTDR e medidor de potência e regista o trabalho feito. Em manutenção, localiza e repara avarias na rede.</p>
<h3>Como me candidato a uma vaga na Império Global?</h3>
<p>Através da <a href="../recrutamento.html">página de recrutamento</a> do site, onde estão as funções abertas e o formulário de candidatura, ou por email para <a href="mailto:rh@imperioglobal.eu">rh@imperioglobal.eu</a>.</p>

<h2 id="conclusao">Conclusão</h2>
<p>As redes de fibra não se constroem sozinhas. Precisam de pessoas com mãos, rigor e vontade de aprender — e oferecem, a quem entra, uma profissão com futuro.</p>
<p>A Império Global está a recrutar técnicos de telecomunicações, auxiliares e manobradores em Portugal, com ou sem experiência. <a href="../recrutamento.html">Candidate-se aqui</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="rede-ftth-o-que-e.html">Rede FTTH: o que é, como funciona e como se constrói</a>.</p>
`,
      },
    },
  },
  {
    slug: 'ited-itur-o-que-sao',
    cat: 'regulamentacao',
    date: '2026-12-18',
    cover: 'ited-itur-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'ITED e ITUR: o que são e porque contam numa obra de telecomunicações',
        desc: 'O que são as regras ITED e ITUR em Portugal, a que obras se aplicam, quem intervém e porque condicionam a chegada da fibra a edifícios e urbanizações.',
        excerpt: 'As regras que definem como se preparam edifícios e urbanizações para receber telecomunicações — e porque um operador as verifica antes de ligar a fibra.',
        faq: [
          { q:'O que significa ITED?', a:'ITED significa Infraestruturas de Telecomunicações em Edifícios. É o conjunto de regras técnicas que definem como um edifício deve ser preparado para receber serviços de telecomunicações: tubagens, caixas, armários e cablagem, incluindo fibra ótica.' },
          { q:'O que significa ITUR?', a:'ITUR significa Infraestruturas de Telecomunicações em Loteamentos, Urbanizações e Conjuntos de Edifícios. Aplica-se ao espaço exterior — condutas, câmaras e cabos que ligam os edifícios de um loteamento ou urbanização às redes dos operadores.' },
          { q:'Quem regula o ITED e o ITUR?', a:'A ANACOM, a autoridade nacional de comunicações, que publica os manuais técnicos e gere a habilitação de projetistas e instaladores. O regime legal de base é o Decreto-Lei n.º 123/2009, com as alterações posteriores.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>ITED: regras para as infraestruturas de telecomunicações dentro dos edifícios.</li>
<li>ITUR: regras para loteamentos, urbanizações e conjuntos de edifícios, no espaço exterior.</li>
<li>Ambas são reguladas pela ANACOM e exigem projeto e instalação por técnicos habilitados.</li>
<li>Uma infraestrutura bem feita é o que permite ao operador levar a fibra até cada casa sem obras extra.</li>
</ul></div>

<p class="lead">Para a fibra chegar a uma casa, não basta o operador ter rede na rua. O edifício tem de ter por onde a fibra passar, e a urbanização tem de ter por onde ligar o edifício à rede. Em Portugal, as regras que definem essa preparação chamam-se ITED e ITUR — e quem constrói redes cruza-se com elas todos os dias.</p>

<h2 id="ited">ITED: telecomunicações dentro do edifício</h2>
<p>ITED significa Infraestruturas de Telecomunicações em Edifícios. Define como um edifício deve ser preparado para receber serviços de telecomunicações: as tubagens, as caixas, os armários de telecomunicações e a cablagem até cada fração, incluindo fibra ótica. Aplica-se a edifícios novos e a obras de alteração em edifícios existentes.</p>

<h2 id="itur">ITUR: telecomunicações na urbanização</h2>
<p>ITUR significa Infraestruturas de Telecomunicações em Loteamentos, Urbanizações e Conjuntos de Edifícios. Trata do espaço exterior: as condutas, as câmaras de visita e os cabos que ligam os edifícios entre si e às redes dos operadores. É a ponte entre a rede pública e a infraestrutura ITED de cada edifício.</p>

<h2 id="quem">Quem intervém</h2>
<ul>
<li><strong>ANACOM</strong> — publica os manuais técnicos e gere a habilitação dos técnicos.</li>
<li><strong>Projetista habilitado</strong> — elabora o projeto da infraestrutura.</li>
<li><strong>Instalador habilitado</strong> — executa a instalação de acordo com o projeto e ensaia-a.</li>
<li><strong>Dono de obra</strong> — garante que a infraestrutura é projetada e executada segundo as regras.</li>
</ul>
<p>O regime legal de base é o Decreto-Lei n.º 123/2009, com as alterações posteriores. Os detalhes técnicos — dimensões, materiais, ensaios — estão nos manuais ITED e ITUR publicados pela ANACOM.</p>

<blockquote>Uma infraestrutura ITED bem feita é invisível para quem mora no edifício. Só se nota quando falta.</blockquote>

<h2 id="na-obra">O que significa para uma obra de fibra</h2>
<p>Quando a infraestrutura cumpre as regras, o operador chega à caixa do edifício e leva a fibra até cada fração sem partir paredes. Quando não cumpre — tubos obstruídos, caixas sem espaço, percursos interrompidos — cada ligação passa a exigir trabalho extra, mais tempo e, às vezes, autorização dos condóminos. Por isso, num <a href="survey-projeto-redes-ftth.html">survey</a> bem feito, o estado da infraestrutura dos edifícios é levantado antes de se fechar o projeto.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>O que significa ITED?</h3>
<p>ITED significa Infraestruturas de Telecomunicações em Edifícios. É o conjunto de regras técnicas que definem como um edifício deve ser preparado para receber serviços de telecomunicações: tubagens, caixas, armários e cablagem, incluindo fibra ótica.</p>
<h3>O que significa ITUR?</h3>
<p>ITUR significa Infraestruturas de Telecomunicações em Loteamentos, Urbanizações e Conjuntos de Edifícios. Aplica-se ao espaço exterior — condutas, câmaras e cabos que ligam os edifícios de um loteamento ou urbanização às redes dos operadores.</p>
<h3>Quem regula o ITED e o ITUR?</h3>
<p>A ANACOM, a autoridade nacional de comunicações, que publica os manuais técnicos e gere a habilitação de projetistas e instaladores. O regime legal de base é o Decreto-Lei n.º 123/2009, com as alterações posteriores.</p>

<h2 id="conclusao">Conclusão</h2>
<p>ITED e ITUR são o que liga a rede do operador à casa de cada cliente. Conhecê-las bem poupa tempo em obra, evita retrabalho e acelera a chegada da fibra a edifícios novos e existentes.</p>
<p>A Império Global constrói e mantém infraestruturas de telecomunicações em Portugal e na Bélgica. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="rede-ftth-o-que-e.html">Rede FTTH: o que é, como funciona e como se constrói</a>.</p>
`,
      },
    },
  },
  {
    slug: 'tipos-cabo-fibra-otica',
    cat: 'fibra',
    date: '2026-12-16',
    cover: 'tipos-cabo-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Tipos de cabo de fibra ótica: monomodo, multimodo e qual usar em cada troço',
        desc: 'As diferenças entre fibra monomodo e multimodo, o que significam G.652.D e G.657.A e que tipo de cabo se usa em conduta, em apoios e dentro dos edifícios.',
        excerpt: 'Monomodo ou multimodo, G.652.D ou G.657.A, conduta ou apoios: como se escolhe o cabo certo para cada parte de uma rede.',
        faq: [
          { q:'Qual a diferença entre fibra monomodo e multimodo?', a:'A fibra monomodo tem um núcleo muito fino, de cerca de 9 µm, e transporta a luz a grandes distâncias com pouca perda: é a usada nas redes de operadores e em FTTH. A multimodo tem um núcleo maior, de 50 ou 62,5 µm, e é usada em distâncias curtas, como dentro de centros de dados e edifícios.' },
          { q:'O que é uma fibra G.657.A?', a:'É uma fibra monomodo resistente à curvatura, definida numa recomendação da ITU-T. Admite raios de curvatura mais apertados do que a G.652.D sem perder sinal, por isso é preferida em caixas, fachadas e no interior dos edifícios.' },
          { q:'Que cabo se usa numa rede aérea?', a:'Usam-se cabos próprios para instalação em apoios, como cabos autossuportados, que aguentam a tração e as condições exteriores sem precisarem de um cabo de aço separado. A escolha exata depende do vão entre apoios e das cargas previstas em projeto.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>Redes de operador e FTTH usam fibra monomodo; a multimodo fica para distâncias curtas.</li>
<li>G.652.D é a fibra monomodo padrão; a G.657.A aguenta curvas mais apertadas.</li>
<li>O cabo escolhe-se pelo sítio onde vai: conduta, apoios, fachada ou interior.</li>
<li>Um cabo errado não falha no primeiro dia — falha com o tempo.</li>
</ul></div>

<p class="lead">Um cabo de fibra ótica parece-se muito com outro por fora. Por dentro, e na forma como é construído, pode ser completamente diferente. Escolher o cabo certo para cada troço de uma rede é uma decisão de projeto que pesa nas perdas, na resistência e na manutenção durante décadas.</p>

<h2 id="mono-multi">Monomodo ou multimodo</h2>
<p><strong>Fibra monomodo.</strong> Tem um núcleo muito fino, de cerca de 9 µm, que deixa passar um único modo de luz. Perde pouco sinal e chega longe, por isso é a fibra das redes de operadores, das ligações entre centrais e de toda a rede <a href="rede-ftth-o-que-e.html">FTTH</a>.</p>
<p><strong>Fibra multimodo.</strong> Tem um núcleo maior, de 50 ou 62,5 µm, e é usada em distâncias curtas, sobretudo dentro de centros de dados e redes de edifícios. Não é a escolha para levar fibra até casa dos clientes.</p>

<h2 id="normas">G.652.D e G.657.A: o que significam</h2>
<p>São designações de recomendações da ITU-T para fibras monomodo. A <strong>G.652.D</strong> é a fibra monomodo padrão, usada na maior parte dos cabos de rede. A <strong>G.657.A</strong> é compatível com ela, mas foi pensada para resistir a curvas mais apertadas sem perder sinal — por isso é preferida em <a href="caixa-de-juncao-fibra-otica.html">caixas</a>, fachadas e no interior dos edifícios, onde o espaço é curto.</p>

<blockquote>Uma curva demasiado apertada não parte a fibra: rouba-lhe sinal. E esse sinal faz falta no orçamento de perdas.</blockquote>

<h2 id="onde">Que cabo para cada troço</h2>
<ul>
<li><strong>Conduta subterrânea</strong> — cabos de tubo solto com proteção contra humidade; para microcondutas, microcabos instalados por sopro.</li>
<li><strong>Apoios</strong> — cabos autossuportados, preparados para a tração e para o vão entre postes.</li>
<li><strong>Fachada</strong> — cabos de menor diâmetro, resistentes à radiação UV e fáceis de fixar.</li>
<li><strong>Ramal e interior</strong> — cabos de pequena capacidade com fibra G.657.A, para curvas apertadas e caminhos curtos.</li>
</ul>
<p>A escolha entre rede <a href="rede-aerea-ou-subterranea.html">aérea ou subterrânea</a> decide-se troço a troço — e com ela, o tipo de cabo.</p>

<h2 id="obra">O que conta na obra</h2>
<ul>
<li>Respeitar a tração máxima e o raio mínimo de curvatura indicados pelo fabricante.</li>
<li>Deixar reservas de cabo nas caixas, para futuras intervenções.</li>
<li>Identificar cada cabo e o número de fibras, de acordo com o projeto.</li>
<li>Medir depois de instalar, para confirmar que o cabo não sofreu durante a instalação.</li>
</ul>

<h2 id="faq">Perguntas frequentes</h2>
<h3>Qual a diferença entre fibra monomodo e multimodo?</h3>
<p>A fibra monomodo tem um núcleo muito fino, de cerca de 9 µm, e transporta a luz a grandes distâncias com pouca perda: é a usada nas redes de operadores e em FTTH. A multimodo tem um núcleo maior, de 50 ou 62,5 µm, e é usada em distâncias curtas, como dentro de centros de dados e edifícios.</p>
<h3>O que é uma fibra G.657.A?</h3>
<p>É uma fibra monomodo resistente à curvatura, definida numa recomendação da ITU-T. Admite raios de curvatura mais apertados do que a G.652.D sem perder sinal, por isso é preferida em caixas, fachadas e no interior dos edifícios.</p>
<h3>Que cabo se usa numa rede aérea?</h3>
<p>Usam-se cabos próprios para instalação em apoios, como cabos autossuportados, que aguentam a tração e as condições exteriores sem precisarem de um cabo de aço separado. A escolha exata depende do vão entre apoios e das cargas previstas em projeto.</p>

<h2 id="conclusao">Conclusão</h2>
<p>O cabo certo no sítio certo é o que mantém uma rede de fibra com margem durante décadas. Escolhe-se em projeto, instala-se com cuidado e confirma-se com medição.</p>
<p>A Império Global constrói, expande e mantém redes de fibra ótica em Portugal e na Bélgica. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="orcamento-de-perdas-fibra-otica.html">Orçamento de perdas numa ligação de fibra ótica</a>.</p>
`,
      },
    },
  },
  {
    slug: 'divisores-oticos-rede-ftth',
    cat: 'fibra',
    date: '2026-12-09',
    cover: 'divisores-oticos-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Divisores óticos numa rede FTTH: o que são e como escolher a arquitetura',
        desc: 'O que faz um divisor ótico numa rede FTTH, quanto perde, as diferenças entre divisão centralizada e em cascata e o que pesar na escolha.',
        excerpt: 'O componente que permite a uma só fibra servir dezenas de clientes, quanto custa em sinal e como se decide onde colocá-lo.',
        faq: [
          { q:'O que é um divisor ótico?', a:'É um componente passivo que reparte o sinal de uma fibra por várias saídas, por exemplo 1 para 8, 1 para 16 ou 1 para 32. Não precisa de energia e é a peça que permite a uma rede PON servir vários clientes a partir de uma única fibra na central.' },
          { q:'Quanto perde um divisor ótico?', a:'Depende da razão de divisão. Como valores de referência, um divisor 1:2 perde cerca de 3,5 dB, um 1:8 cerca de 10,5 dB, um 1:16 cerca de 13,5 dB e um 1:32 cerca de 17 dB. É normalmente o elemento que mais consome do orçamento de perdas.' },
          { q:'Divisão centralizada ou em cascata?', a:'A centralizada concentra a divisão num só ponto, o que facilita a gestão e a localização de avarias, mas exige mais fibra até cada cliente. A cascata reparte a divisão por dois ou mais níveis, poupa fibra e cabos, mas espalha pontos de intervenção pela rede. A escolha depende da densidade de clientes e da infraestrutura existente.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>O divisor ótico reparte o sinal de uma fibra por várias saídas, sem energia: é o coração de uma rede PON.</li>
<li>É também o componente que mais perde: cerca de 17 dB num divisor 1:32.</li>
<li>Pode concentrar-se num só ponto (centralizado) ou repartir-se por níveis (cascata). Cada opção muda a quantidade de fibra, a gestão e a manutenção.</li>
<li>A decisão toma-se em projeto, com o orçamento de perdas e o terreno à frente.</li>
</ul></div>

<p class="lead">Numa rede FTTH, uma única fibra que sai da central chega a dezenas de casas. Quem faz essa multiplicação é o divisor ótico: um componente passivo, sem alimentação elétrica, que reparte a luz que recebe por várias saídas. É simples por fora e decisivo por dentro, porque condiciona quanto sinal sobra, quanta fibra é preciso instalar e onde vão estar os pontos de intervenção durante a vida da rede.</p>

<h2 id="o-que-e">O que é e como funciona</h2>
<p>Um divisor ótico recebe a luz numa entrada e distribui-a por várias saídas, em razões como 1:2, 1:4, 1:8, 1:16, 1:32 ou 1:64. Por ser passivo, não precisa de energia nem de manutenção eletrónica, o que o torna adequado para caixas no exterior. Os mais usados em FTTH são os de tecnologia PLC, que repartem o sinal de forma uniforme por todas as saídas.</p>

<h2 id="perdas">Quanto perde: o peso no orçamento de perdas</h2>
<p>Dividir a luz tem um custo: cada saída recebe só uma parte. Como valores de referência:</p>
<ul>
<li><strong>1:2</strong> — cerca de 3,5 dB</li>
<li><strong>1:8</strong> — cerca de 10,5 dB</li>
<li><strong>1:16</strong> — cerca de 13,5 dB</li>
<li><strong>1:32</strong> — cerca de 17 dB</li>
</ul>
<p>É, de longe, o elemento que mais consome do <a href="survey-projeto-redes-ftth.html">orçamento de perdas</a> de uma ligação. Por isso o resto da rede tem de ser construído com rigor: cada <a href="fusao-fibra-otica.html">fusão</a> e cada conector somam ao que o divisor já gastou.</p>

<blockquote>O divisor decide quanto sinal sobra. Tudo o resto da obra decide se essa margem chega ao cliente.</blockquote>

<h2 id="arquitetura">Centralizado ou em cascata</h2>
<p><strong>Divisão centralizada.</strong> Toda a divisão acontece num único ponto, por exemplo um armário ou uma caixa principal com um divisor 1:32. A gestão é simples e as avarias localizam-se depressa, mas é preciso levar uma fibra dedicada desse ponto até cada cliente.</p>
<p><strong>Divisão em cascata.</strong> A divisão é feita em dois ou mais níveis, por exemplo 1:4 num ponto e 1:8 mais à frente. Poupa fibra e cabos de maior capacidade e adapta-se bem a zonas dispersas, mas multiplica os pontos que é preciso documentar e manter.</p>
<p>Não há uma resposta única. A escolha depende da densidade de clientes, das condutas e apoios disponíveis e da forma como o operador quer gerir a rede — tudo informação que se recolhe no survey e se fixa no projeto.</p>

<h2 id="obra">O que conta na obra</h2>
<ul>
<li>Instalar o divisor na caixa e na posição previstas em projeto, com as saídas identificadas.</li>
<li>Respeitar o raio de curvatura das fibras na arrumação dentro da caixa.</li>
<li>Medir cada ligação depois da instalação e comparar com o orçamento de perdas.</li>
<li>Documentar que saída serve que cliente, para que uma futura intervenção seja rápida.</li>
</ul>

<h2 id="faq">Perguntas frequentes</h2>
<h3>O que é um divisor ótico?</h3>
<p>É um componente passivo que reparte o sinal de uma fibra por várias saídas, por exemplo 1 para 8, 1 para 16 ou 1 para 32. Não precisa de energia e é a peça que permite a uma rede PON servir vários clientes a partir de uma única fibra na central.</p>
<h3>Quanto perde um divisor ótico?</h3>
<p>Depende da razão de divisão. Como valores de referência, um divisor 1:2 perde cerca de 3,5 dB, um 1:8 cerca de 10,5 dB, um 1:16 cerca de 13,5 dB e um 1:32 cerca de 17 dB. É normalmente o elemento que mais consome do orçamento de perdas.</p>
<h3>Divisão centralizada ou em cascata?</h3>
<p>A centralizada concentra a divisão num só ponto, o que facilita a gestão e a localização de avarias, mas exige mais fibra até cada cliente. A cascata reparte a divisão por dois ou mais níveis, poupa fibra e cabos, mas espalha pontos de intervenção pela rede. A escolha depende da densidade de clientes e da infraestrutura existente.</p>

<h2 id="conclusao">Conclusão</h2>
<p>O divisor ótico é pequeno, barato e passivo — e mesmo assim define boa parte do comportamento de uma rede FTTH. Escolher bem a arquitetura e instalá-lo com rigor é o que permite à rede servir mais clientes com margem.</p>
<p>A Império Global constrói, expande e mantém redes de fibra ótica em Portugal e na Bélgica, com equipas próprias e medição documentada em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="rede-ftth-o-que-e.html">Rede FTTH: o que é, como funciona e como se constrói</a>.</p>
`,
      },
    },
  },
  {
    slug: 'orcamento-de-perdas-fibra-otica',
    cat: 'fibra',
    date: '2026-12-07',
    cover: 'orcamento-perdas-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Orçamento de perdas em fibra ótica: como se calcula e porque decide a rede',
        desc: 'O que é o orçamento de perdas de uma ligação de fibra ótica, como se calcula passo a passo, valores de referência e como se confirma em obra.',
        excerpt: 'A conta que diz se uma ligação de fibra funciona: o que entra, como se calcula e porque se define antes da obra.',
        faq: [
          { q:'O que é o orçamento de perdas?', a:'É a diferença entre a potência que o emissor envia e a mínima que o recetor precisa para funcionar. Essa margem tem de chegar para todas as perdas da ligação: fibra, fusões, conectores e divisores ópticos, com uma reserva de segurança.' },
          { q:'Como se calcula a perda de uma ligação?', a:'Soma-se a atenuação da fibra (comprimento vezes dB por quilómetro), a perda de cada fusão, de cada par de conectores e dos divisores, e acrescenta-se uma margem de segurança. O total tem de ficar abaixo do orçamento disponível.' },
          { q:'Que margem de segurança se deve deixar?', a:'É comum reservar alguns decibéis para envelhecimento, reparações futuras e variações de temperatura. O valor exato é definido pelo operador ou no caderno de encargos do projeto.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>O orçamento de perdas é a margem de sinal entre o que o emissor envia e o que o recetor precisa.</li>
<li>Calcula-se somando fibra, fusões, conectores e divisores, mais uma reserva de segurança.</li>
<li>Define-se em projeto, antes da obra, e é o critério com que a rede é aceite.</li>
<li>Em obra confirma-se com medidor de potência e com OTDR.</li>
</ul></div>

<p class="lead">Uma ligação de fibra ótica funciona ou não funciona por causa de uma conta. O emissor envia uma certa potência; o recetor precisa de um mínimo para ler o sinal. Tudo o que está pelo meio — quilómetros de fibra, fusões, conectores, divisores — consome parte dessa diferença. O orçamento de perdas é essa conta, feita antes de construir, e é com ela que a rede é aceite no fim.</p>

<h2 id="o-que-entra">O que entra na conta</h2>
<ul>
<li><strong>Fibra:</strong> comprimento × atenuação. Em fibra monomodo, valores de referência de cerca de 0,35 dB/km a 1310 nm e 0,2 dB/km a 1550 nm.</li>
<li><strong>Fusões:</strong> número de fusões × perda por fusão, tipicamente até 0,1 dB cada.</li>
<li><strong>Conectores:</strong> número de pares × perda por par, tipicamente até 0,5 dB.</li>
<li><strong>Divisores óticos:</strong> a parcela maior numa rede FTTH, por exemplo cerca de 17 dB num 1:32.</li>
<li><strong>Margem de segurança:</strong> reserva para envelhecimento, reparações e temperatura.</li>
</ul>

<h2 id="exemplo">Um exemplo simples</h2>
<p>Uma ligação de 5 km a 1310 nm, com 12 fusões, 4 pares de conectores e um divisor 1:32:</p>
<ul>
<li>Fibra: 5 × 0,35 = 1,75 dB</li>
<li>Fusões: 12 × 0,1 = 1,2 dB</li>
<li>Conectores: 4 × 0,5 = 2,0 dB</li>
<li>Divisor 1:32: cerca de 17 dB</li>
</ul>
<p>Total: cerca de 22 dB, antes da margem de segurança. Este valor tem de caber no orçamento que o equipamento do operador oferece. Se não couber, muda-se o projeto — não a obra.</p>

<blockquote>O orçamento de perdas define-se antes da obra. Se se define depois, a medição aprova tudo.</blockquote>

<h2 id="obra">Como se confirma em obra</h2>
<p>Depois de construída, cada ligação é medida. O medidor de potência com fonte ótica dá a perda total real, que tem de ficar dentro do orçamento. O <a href="otdr-como-ler-relatorio.html">OTDR</a> mostra onde está cada perda, evento a evento, e permite identificar uma <a href="fusao-fibra-otica.html">fusão</a> ou um conector fora do valor esperado.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>O que é o orçamento de perdas?</h3>
<p>É a diferença entre a potência que o emissor envia e a mínima que o recetor precisa para funcionar. Essa margem tem de chegar para todas as perdas da ligação: fibra, fusões, conectores e divisores óticos, com uma reserva de segurança.</p>
<h3>Como se calcula a perda de uma ligação?</h3>
<p>Soma-se a atenuação da fibra (comprimento vezes dB por quilómetro), a perda de cada fusão, de cada par de conectores e dos divisores, e acrescenta-se uma margem de segurança. O total tem de ficar abaixo do orçamento disponível.</p>
<h3>Que margem de segurança se deve deixar?</h3>
<p>É comum reservar alguns decibéis para envelhecimento, reparações futuras e variações de temperatura. O valor exato é definido pelo operador ou no caderno de encargos do projeto.</p>

<h2 id="conclusao">Conclusão</h2>
<p>O orçamento de perdas é a régua com que uma rede de fibra é desenhada, construída e aceite. Respeitá-lo em cada fusão e em cada caixa é o que separa uma rede com folga de uma rede no limite.</p>
<p>A Império Global constrói, certifica e mantém redes de fibra ótica em Portugal e na Bélgica, com medição documentada em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="survey-projeto-redes-ftth.html">Survey e projeto de redes FTTH: o que deve incluir</a>.</p>
`,
      },
    },
  },
  {
    slug: 'rede-aerea-ou-subterranea',
    cat: 'projeto',
    date: '2026-12-05',
    cover: 'aerea-subterranea-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Rede de fibra aérea ou subterrânea: como decidir o traçado',
        desc: 'Vantagens e limitações das redes de fibra ótica aéreas e subterrâneas, os critérios que pesam na decisão e porque se decide troço a troço.',
        excerpt: 'Custo, prazo, exposição e manutenção: os critérios que decidem se um troço de fibra vai em apoios ou em conduta.',
        faq: [
          { q:'Qual é mais barata, a rede aérea ou a subterrânea?', a:'Em regra, a rede aérea tem menor investimento inicial e instala-se mais depressa, sobretudo quando há apoios com capacidade. A subterrânea custa mais a construir, mas fica mais protegida. A comparação justa inclui o custo de manutenção ao longo dos anos.' },
          { q:'A rede aérea avaria mais?', a:'Está mais exposta a vento, vegetação, veículos e obras de terceiros, por isso tende a ter mais incidentes. Em contrapartida, as avarias costumam ser mais fáceis de localizar e de reparar do que numa conduta enterrada.' },
          { q:'Pode uma rede misturar troços aéreos e subterrâneos?', a:'Sim, e é o mais comum. A decisão faz-se troço a troço, conforme a infraestrutura existente, o licenciamento e a exposição de cada zona.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>A rede aérea instala-se depressa e com menor investimento inicial, mas fica exposta.</li>
<li>A subterrânea custa mais a construir, pede licenciamento, e fica protegida.</li>
<li>A decisão não é para a rede inteira: toma-se troço a troço.</li>
<li>O que já existe no terreno — condutas e apoios — muda a conta toda, e só o survey o revela.</li>
</ul></div>

<p class="lead">Uma das primeiras decisões de qualquer projeto de fibra ótica é por onde passa o cabo: em apoios, no ar, ou em conduta, debaixo do chão. A resposta certa raramente é a mesma para toda a rede. Depende do custo de cada quilómetro, do prazo, do que já existe no terreno e de quem vai manter a rede nos anos seguintes.</p>

<h2 id="aerea">Rede aérea</h2>
<p>O cabo é instalado em apoios — postes próprios ou partilhados. Instala-se depressa, exige menos obra civil e tem um investimento inicial mais baixo, sobretudo quando existem apoios com capacidade disponível. Em troca, fica exposto ao vento, à vegetação, a veículos e a obras de terceiros. As avarias são mais frequentes, mas costumam ser fáceis de localizar e de reparar.</p>

<h2 id="subterranea">Rede subterrânea</h2>
<p>O cabo segue em conduta enterrada, aproveitando condutas existentes ou abrindo vala. Custa mais a construir e exige licenciamento para ocupar a via pública. Em troca, fica protegido: as avarias são raras. Quando acontecem, chegar ao cabo pode demorar mais, o que torna a documentação da obra ainda mais importante.</p>

<blockquote>A melhor rede não é aérea nem subterrânea. É a que foi decidida com o terreno à frente e a manutenção dos próximos anos em mente.</blockquote>

<h2 id="criterios">Os critérios que pesam</h2>
<ol>
<li><strong>Custo por quilómetro</strong>, hoje e ao longo da vida da rede, incluindo manutenção.</li>
<li><strong>Prazo</strong> que o projeto suporta, incluindo o tempo de licenciamento.</li>
<li><strong>Exposição</strong> de cada troço: zonas arborizadas, tráfego pesado, obras previstas.</li>
<li><strong>Infraestrutura existente:</strong> uma conduta com espaço livre ou um apoio com capacidade podem inverter a decisão.</li>
<li><strong>Quem mantém a rede</strong> e com que capacidade de resposta.</li>
</ol>
<p>Os pontos 3 e 4 só se conhecem no local. É por isso que a decisão de traçado nasce no <a href="survey-projeto-redes-ftth.html">survey</a>, não no gabinete.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>Qual é mais barata, a rede aérea ou a subterrânea?</h3>
<p>Em regra, a rede aérea tem menor investimento inicial e instala-se mais depressa, sobretudo quando há apoios com capacidade. A subterrânea custa mais a construir, mas fica mais protegida. A comparação justa inclui o custo de manutenção ao longo dos anos.</p>
<h3>A rede aérea avaria mais?</h3>
<p>Está mais exposta a vento, vegetação, veículos e obras de terceiros, por isso tende a ter mais incidentes. Em contrapartida, as avarias costumam ser mais fáceis de localizar e de reparar do que numa conduta enterrada.</p>
<h3>Pode uma rede misturar troços aéreos e subterrâneos?</h3>
<p>Sim, e é o mais comum. A decisão faz-se troço a troço, conforme a infraestrutura existente, o licenciamento e a exposição de cada zona.</p>

<h2 id="conclusao">Conclusão</h2>
<p>Aéreo ou subterrâneo não é uma escolha de princípio — é uma decisão técnica e económica, troço a troço. Tomada com dados do terreno, poupa custo na construção e avarias durante anos.</p>
<p>A Império Global constrói redes de telecomunicações aéreas e subterrâneas em Portugal e na Bélgica, com equipas próprias. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="manutencao-preventiva-fibra-otica.html">Manutenção preventiva em redes de fibra ótica: quando compensa</a>.</p>
`,
      },
    },
  },
  {
    slug: 'caixa-de-juncao-fibra-otica',
    cat: 'fibra',
    date: '2026-12-03',
    cover: 'caixa-juncao-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Caixa de junção de fibra ótica: o que é e como se monta bem',
        desc: 'O que é uma caixa de junção de fibra ótica, para que serve, como se organiza por dentro e os erros de montagem que mais causam avarias.',
        excerpt: 'Onde as fibras se unem e se protegem: o que é uma caixa de junção e o que separa uma montagem limpa de uma avaria futura.',
        faq: [
          { q:'Para que serve uma caixa de junção?', a:'Protege as fusões entre cabos de fibra ótica contra água, pó e esforços mecânicos, e organiza as fibras em bandejas para que possam ser identificadas e intervencionadas no futuro.' },
          { q:'Onde se instalam as caixas de junção?', a:'Em câmaras de visita, em apoios de redes aéreas, em fachadas ou no interior de edifícios — onde um cabo termina, deriva ou é emendado.' },
          { q:'Qual é o erro mais comum na montagem?', a:'Arrumar as fibras com curvaturas demasiado apertadas nas bandejas. A fusão pode estar perfeita e a ligação perder sinal por curvatura, sobretudo a 1550 nm.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>A caixa de junção protege as fusões e organiza as fibras onde um cabo é emendado ou derivado.</li>
<li>Por dentro, as fibras ficam arrumadas em bandejas, identificadas pelo código de cores.</li>
<li>Os erros que mais causam avarias: má vedação, curvaturas apertadas e falta de identificação.</li>
<li>Uma caixa bem montada e documentada poupa horas em qualquer intervenção futura.</li>
</ul></div>

<p class="lead">Num troço de fibra ótica, as fusões não ficam soltas: ficam dentro de uma caixa de junção. É ali que os cabos se emendam, que as derivações saem para outros ramais e que, anos depois, uma equipa de manutenção vai abrir para resolver uma avaria. Uma caixa bem montada é invisível. Uma mal montada é uma avaria com data marcada.</p>

<h2 id="o-que-e">O que é e para que serve</h2>
<p>A caixa de junção é um invólucro estanque que protege as fusões contra água, pó e esforços mecânicos. Instala-se em câmaras de visita, em apoios de redes aéreas, em fachadas ou dentro de edifícios — onde um cabo termina, é emendado ou deriva para outro ramal.</p>

<h2 id="por-dentro">Como se organiza por dentro</h2>
<ul>
<li><strong>Entrada dos cabos</strong> com vedação e fixação do elemento de tração, para que o esforço não chegue às fibras.</li>
<li><strong>Bandejas de fusão</strong>, onde cada fusão fica protegida e as fibras arrumadas com o raio de curvatura correto.</li>
<li><strong>Identificação</strong> de cada fibra pelo código de cores e registo do que liga a quê.</li>
<li><strong>Reserva de fibra</strong> suficiente para refazer uma fusão sem ter de cortar o cabo.</li>
</ul>

<blockquote>Uma fusão perfeita mal arrumada na bandeja volta a perder sinal.</blockquote>

<h2 id="erros">Os erros que mais causam avarias</h2>
<ul>
<li><strong>Vedação mal feita:</strong> a humidade entra e, com o tempo, degrada as fibras e as fusões.</li>
<li><strong>Curvaturas apertadas:</strong> a fibra perde sinal por curvatura, mais a 1550 nm do que a 1310 nm, mesmo com a <a href="fusao-fibra-otica.html">fusão</a> perfeita.</li>
<li><strong>Cabo sem fixação:</strong> o esforço de tração passa para as fibras e acaba por partir alguma.</li>
<li><strong>Falta de identificação:</strong> numa avaria, a equipa perde tempo a descobrir que fibra é qual.</li>
</ul>
<p>Todos estes erros aparecem na medição com <a href="otdr-como-ler-relatorio.html">OTDR</a>: uma perda localizada exatamente na distância da caixa. É por isso que cada caixa se mede e documenta antes de a obra ser entregue.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>Para que serve uma caixa de junção?</h3>
<p>Protege as fusões entre cabos de fibra ótica contra água, pó e esforços mecânicos, e organiza as fibras em bandejas para que possam ser identificadas e intervencionadas no futuro.</p>
<h3>Onde se instalam as caixas de junção?</h3>
<p>Em câmaras de visita, em apoios de redes aéreas, em fachadas ou no interior de edifícios — onde um cabo termina, deriva ou é emendado.</p>
<h3>Qual é o erro mais comum na montagem?</h3>
<p>Arrumar as fibras com curvaturas demasiado apertadas nas bandejas. A fusão pode estar perfeita e a ligação perder sinal por curvatura, sobretudo a 1550 nm.</p>

<h2 id="conclusao">Conclusão</h2>
<p>A caixa de junção é onde a qualidade de uma rede de fibra se vê de perto: vedação, arrumação, identificação e medição. Feito com método, é trabalho que dura décadas.</p>
<p>A Império Global constrói e mantém redes de fibra ótica em Portugal e na Bélgica, com equipas próprias e medição documentada em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="fusao-fibra-otica.html">Fusão de fibra ótica: como se faz, quanto deve perder e como se verifica</a>.</p>
`,
      },
    },
  },
  {
    slug: 'rede-ftth-o-que-e',
    cat: 'fibra',
    date: '2026-11-25',
    cover: 'rede-ftth-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Rede FTTH: o que é, como funciona e como se constrói',
        desc: 'O que é uma rede FTTH, como chega a fibra ótica da central à casa do cliente, que componentes tem e quais são as fases da sua construção.',
        excerpt: 'Da central à casa do cliente: o que é uma rede FTTH, como funciona e as fases para a construir bem.',
        faq: [
          { q:'O que significa FTTH?', a:'FTTH significa Fiber To The Home: a fibra ótica chega até ao interior da casa ou do escritório do cliente, sem troços em cobre pelo meio. É a forma de ligação que permite as velocidades e a estabilidade mais altas.' },
          { q:'Qual é a diferença entre FTTH, FTTB e FTTC?', a:'A diferença está em até onde chega a fibra. No FTTH chega à casa do cliente; no FTTB (Fiber To The Building) chega ao edifício e o último troço pode ser em cobre; no FTTC (Fiber To The Cabinet) chega a um armário na rua e o resto da ligação é em cobre.' },
          { q:'O que é uma rede PON?', a:'É a arquitetura mais usada em FTTH: uma rede ótica passiva em que uma única fibra que sai da central é dividida por divisores óticos, sem equipamentos alimentados pelo caminho, para servir vários clientes. GPON e XGS-PON são as normas mais comuns.' },
          { q:'Quanto tempo demora a construir uma rede FTTH?', a:'Depende da extensão, do tipo de traçado (aéreo ou subterrâneo), do licenciamento e da infraestrutura que já existe. O que mais encurta o prazo é um survey e um projeto completos antes da obra, porque evitam paragens por surpresas no terreno.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>FTTH (Fiber To The Home) é uma rede em que a fibra ótica chega até à casa ou ao escritório do cliente.</li>
<li>A arquitetura mais comum é a PON: uma fibra sai da central e é dividida por divisores óticos passivos até servir vários clientes.</li>
<li>Os componentes principais são a OLT na central, a rede de alimentação, os divisores, as caixas de distribuição, o ramal de cliente e a ONT em casa.</li>
<li>Construir bem uma rede FTTH é uma sequência: survey, projeto, licenciamento, construção, fusões, certificação e documentação.</li>
</ul></div>

<p class="lead">Quando se fala em «ter fibra», fala-se quase sempre de FTTH. Uma rede FTTH (Fiber To The Home) é uma rede de telecomunicações em que a fibra ótica vai da central do operador até ao interior da casa ou do escritório do cliente, sem troços em cobre pelo meio. É isso que permite velocidades altas, simétricas e estáveis. Por trás de cada ligação há uma rede construída troço a troço, e a qualidade dessa construção decide o serviço durante décadas.</p>

<h2 id="o-que-e">O que é FTTH — e como se distingue de FTTB e FTTC</h2>
<p>As siglas FTTx dizem até onde chega a fibra:</p>
<ul>
<li><strong>FTTH (Fiber To The Home):</strong> a fibra chega à casa do cliente.</li>
<li><strong>FTTB (Fiber To The Building):</strong> a fibra chega ao edifício; o último troço até cada fração pode ser feito em cobre.</li>
<li><strong>FTTC (Fiber To The Cabinet):</strong> a fibra chega a um armário na rua e o resto da ligação é feito em cobre.</li>
</ul>
<p>Quanto mais perto do cliente chega a fibra, menos o serviço depende do cobre — e menos perde com a distância e com as interferências.</p>

<h2 id="como-funciona">Como funciona: a arquitetura PON</h2>
<p>A maior parte das redes FTTH usa uma arquitetura PON (Passive Optical Network, rede ótica passiva). Uma única fibra sai da central e, ao longo do caminho, é dividida por divisores óticos que repartem o sinal por várias fibras — por exemplo, 1 para 32 ou 1 para 64 clientes. Chama-se passiva porque, entre a central e o cliente, não há equipamentos alimentados a eletricidade: só fibra, divisores e ligações.</p>
<p>As normas mais comuns são o GPON e o XGS-PON, que definem as velocidades e a forma como os clientes partilham a mesma fibra. Para quem constrói a rede, a consequência prática é uma: cada divisor, cada fusão e cada conector consome uma parte da potência do sinal, e a soma tem de caber no <a href="survey-projeto-redes-ftth.html">orçamento de perdas definido em projeto</a>.</p>

<h2 id="componentes">Os componentes de uma rede FTTH</h2>
<ol>
<li><strong>OLT (Optical Line Terminal).</strong> O equipamento ativo na central do operador, de onde sai o sinal.</li>
<li><strong>Rede de alimentação.</strong> Os cabos de maior capacidade que levam as fibras da central até às zonas a servir.</li>
<li><strong>Divisores óticos.</strong> Repartem o sinal de uma fibra por várias; podem estar concentrados num ponto ou distribuídos em vários níveis.</li>
<li><strong>Rede de distribuição e caixas.</strong> Os cabos que percorrem ruas e edifícios, com caixas de junção e de distribuição onde se fazem as fusões e as derivações.</li>
<li><strong>Ramal de cliente (drop).</strong> O último troço de fibra, da caixa de distribuição até à casa.</li>
<li><strong>ONT (Optical Network Terminal).</strong> O equipamento em casa do cliente que converte o sinal ótico para a rede da casa.</li>
</ol>

<blockquote>Uma rede FTTH é tão boa quanto o troço mais mal construído. O cliente não vê o traçado — vê a ligação que cai.</blockquote>

<h2 id="como-se-constroi">Como se constrói uma rede FTTH: as fases</h2>
<ol>
<li><strong>Survey.</strong> Confirmar no terreno o que existe: condutas, apoios, acessos e obstáculos que o mapa não mostra.</li>
<li><strong>Projeto.</strong> Definir o traçado, a localização dos divisores e das caixas, as capacidades dos cabos e o orçamento de perdas.</li>
<li><strong>Licenciamento.</strong> Obter as autorizações necessárias para ocupar a via pública ou infraestruturas existentes.</li>
<li><strong>Construção.</strong> Abertura de vala ou uso de condutas existentes na rede subterrânea, ou instalação em apoios na rede aérea, e passagem dos cabos.</li>
<li><strong>Fusões e montagem.</strong> Unir as fibras nas caixas de junção e de distribuição. Cada <a href="fusao-fibra-otica.html">fusão bem feita perde menos de 0,1 dB</a>.</li>
<li><strong>Certificação.</strong> Medir a rede com medidor de potência e com <a href="otdr-como-ler-relatorio.html">OTDR</a> e comparar com os limites do projeto.</li>
<li><strong>Documentação.</strong> Registar o que foi construído — traçado, caixas, fusões e medições — para que a rede possa ser mantida e expandida.</li>
</ol>

<h2 id="depois">Depois da construção: manutenção</h2>
<p>Uma rede FTTH fica exposta a obras de terceiros, ao tempo e ao crescimento da procura. A <a href="manutencao-preventiva-fibra-otica.html">manutenção preventiva</a> reduz avarias nos troços mais expostos, e a <a href="manutencao-corretiva-fibra-otica.html">manutenção corretiva</a> repõe o serviço quando a avaria acontece. Em ambas, a documentação da obra é o que permite localizar e resolver depressa.</p>

<h2 id="faq">Perguntas frequentes</h2>
<h3>O que significa FTTH?</h3>
<p>FTTH significa Fiber To The Home: a fibra ótica chega até ao interior da casa ou do escritório do cliente, sem troços em cobre pelo meio. É a forma de ligação que permite as velocidades e a estabilidade mais altas.</p>
<h3>Qual é a diferença entre FTTH, FTTB e FTTC?</h3>
<p>A diferença está em até onde chega a fibra. No FTTH chega à casa do cliente; no FTTB (Fiber To The Building) chega ao edifício e o último troço pode ser em cobre; no FTTC (Fiber To The Cabinet) chega a um armário na rua e o resto da ligação é em cobre.</p>
<h3>O que é uma rede PON?</h3>
<p>É a arquitetura mais usada em FTTH: uma rede ótica passiva em que uma única fibra que sai da central é dividida por divisores óticos, sem equipamentos alimentados pelo caminho, para servir vários clientes. GPON e XGS-PON são as normas mais comuns.</p>
<h3>Quanto tempo demora a construir uma rede FTTH?</h3>
<p>Depende da extensão, do tipo de traçado (aéreo ou subterrâneo), do licenciamento e da infraestrutura que já existe. O que mais encurta o prazo é um survey e um projeto completos antes da obra, porque evitam paragens por surpresas no terreno.</p>

<h2 id="conclusao">Conclusão</h2>
<p>Uma rede FTTH parece simples vista de fora: uma fibra que chega a casa. Por dentro, é uma cadeia de decisões e de trabalho no terreno — do survey à certificação — em que cada elo conta para o serviço que o cliente vai ter durante décadas.</p>
<p>A Império Global constrói, expande e mantém redes de telecomunicações em fibra ótica e cobre em Portugal e na Bélgica, com equipas próprias e medição documentada em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="survey-projeto-redes-ftth.html">Survey e projeto de redes FTTH: o que deve incluir</a> — a primeira fase de qualquer rede bem construída.</p>
`,
      },
    },
  },
  {
    slug: 'fusao-fibra-otica',
    cat: 'fibra',
    date: '2026-11-22',
    cover: 'fusao-fibra-otica-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Fusão de fibra ótica: como se faz, quanto deve perder e como se verifica',
        desc: 'Os passos de uma fusão de fibra ótica bem feita, os valores de perda de referência, os erros mais comuns e como se confirma o resultado com OTDR.',
        excerpt: 'Os passos de uma fusão bem feita, quanto deve perder e porque o valor da máquina não chega para aceitar uma rede.',
        faq: [
          { q:'Quanto deve perder uma fusão de fibra ótica?', a:'Em fibra monomodo, uma fusão bem executada fica tipicamente abaixo de 0,1 dB, e muitas ficam entre 0,02 e 0,05 dB. O limite que conta é o definido no projeto ou no caderno de encargos do operador, e é com ele que a medição final se compara.' },
          { q:'A perda estimada pela máquina de fusão é suficiente?', a:'Não. A máquina calcula uma estimativa a partir da imagem das fibras alinhadas. É útil para refazer logo uma fusão má, mas a aceitação faz-se com medição: OTDR nos dois sentidos para cada fusão e medidor de potência para a perda total da ligação.' },
          { q:'Porque se mede a fusão nos dois sentidos?', a:'Porque duas fibras com diâmetros de campo modal ligeiramente diferentes fazem o OTDR mostrar, num sentido, uma perda exagerada e, no outro, um ganho aparente. Só a média das duas medições dá o valor real da fusão.' },
          { q:'Fusão ou conector mecânico: qual escolher?', a:'A fusão tem menor perda, quase nenhuma reflexão e é permanente, por isso é a regra em troços de rede e em caixas de junção. Os conectores e as uniões mecânicas usam-se onde é preciso ligar e desligar, ou em reparações provisórias.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>Uma fusão une duas fibras com um arco elétrico. Bem feita, perde tipicamente menos de 0,1 dB em fibra monomodo.</li>
<li>O resultado decide-se antes do arco: preparação, limpeza e clivagem são a maior parte do trabalho.</li>
<li>A perda que a máquina mostra é uma estimativa. A aceitação faz-se com OTDR nos dois sentidos e com o orçamento de perdas do projeto.</li>
<li>Uma fusão perfeita mal arrumada na caixa de junção volta a perder: o raio de curvatura também conta.</li>
</ul></div>

<p class="lead">Numa rede de fibra ótica há dezenas, por vezes centenas, de fusões entre a central e o cliente. Cada uma consome uma pequena parte da margem da ligação. Uma fusão de fibra ótica é a união permanente de duas fibras por fusão do vidro com um arco elétrico; bem executada em fibra monomodo, perde tipicamente menos de 0,1 dB e quase não reflete luz. Chegar a esse valor de forma repetida, caixa após caixa, é uma questão de método.</p>

<h2 id="o-que-e">O que é uma fusão e porque é a regra</h2>
<p>Uma fibra monomodo tem um núcleo de cerca de 9 µm dentro de uma bainha de vidro de 125 µm, protegida por um revestimento primário de cerca de 250 µm. Unir duas fibras é alinhar dois núcleos mais finos do que um cabelo e fundi-los sem deixar ar, sujidade ou desvio entre eles.</p>
<p>A máquina de fusão faz o alinhamento — nos equipamentos de alinhamento pelo núcleo, observando o próprio núcleo — e aplica um arco elétrico entre dois elétrodos que funde as extremidades. O resultado é uma ligação contínua de vidro: menor perda do que um conector, praticamente sem reflexão e permanente. Por isso é a regra nos troços de rede e nas caixas de junção.</p>

<h2 id="passos">Os passos de uma fusão bem feita</h2>
<ol>
<li><strong>Preparar o cabo.</strong> Abrir o cabo e o tubo sem marcar as fibras, identificar cada uma pelo código de cores e deixar o comprimento de reserva necessário para a arrumação na bandeja.</li>
<li><strong>Colocar a manga de proteção.</strong> Antes de cortar seja o que for, enfiar a manga termorretrátil numa das fibras. Esquecê-la obriga a refazer a fusão.</li>
<li><strong>Remover o revestimento e limpar.</strong> Retirar o revestimento primário com o descarnador próprio e limpar o vidro com álcool isopropílico e toalhete sem pelo. Depois de limpa, a fibra não volta a tocar em nada.</li>
<li><strong>Clivar.</strong> A clivadora corta a fibra com uma face plana e perpendicular. É o passo que mais decide a perda: a máquina mede o ângulo de corte, e um ângulo fora do limite configurado, tipicamente abaixo de 0,5° a 1°, deve ser repetido.</li>
<li><strong>Alinhar e fundir.</strong> As fibras entram na máquina, que as alinha, verifica as faces e aplica o arco. O programa de fusão tem de corresponder ao tipo de fibra.</li>
<li><strong>Ler a estimativa e decidir.</strong> A máquina apresenta uma perda estimada. Se estiver acima do limite, ou se a imagem mostrar bolhas ou desvio, refaz-se de imediato: é o momento mais barato para corrigir.</li>
<li><strong>Proteger e arrumar.</strong> A manga é aquecida sobre a fusão e a fibra é arrumada na bandeja da caixa de junção, sem tensão e respeitando o raio mínimo de curvatura.</li>
</ol>

<h2 id="quanto-perde">Quanto deve perder: os valores de referência</h2>
<p>Em fibra monomodo, uma fusão bem executada fica tipicamente abaixo de 0,1 dB, e muitas ficam entre 0,02 e 0,05 dB. Parecem números irrelevantes até se somarem: vinte fusões a 0,05 dB gastam 1 dB; vinte fusões a 0,3 dB gastam 6 dB. Numa rede com divisores óticos, essa diferença pode ser a margem toda.</p>
<p>O valor que serve de critério não é o de um manual genérico: é o limite definido no projeto ou no caderno de encargos do operador, que decorre do <a href="survey-projeto-redes-ftth.html">orçamento de perdas da ligação</a>.</p>

<blockquote>A máquina diz quanto a fusão deve ter perdido. Só a medição diz quanto perdeu.</blockquote>

<h2 id="verificar">Como se verifica: estimativa, OTDR e potência</h2>
<p>A perda que a máquina mostra é calculada a partir da imagem das fibras alinhadas. É uma boa ferramenta de triagem, mas não é uma medição. A verificação faz-se em duas camadas:</p>
<ul>
<li><strong>OTDR.</strong> Mostra cada fusão como um degrau no traçado, com a sua distância e perda. Mede-se nos dois sentidos e faz-se a média, porque fibras com diâmetros de campo modal diferentes dão, num sentido, uma perda exagerada e, no outro, um ganho aparente. O <a href="otdr-como-ler-relatorio.html">guia de leitura de um relatório OTDR</a> explica o traçado evento a evento.</li>
<li><strong>Medidor de potência e fonte ótica.</strong> Medem a perda total real da ligação, que tem de caber no orçamento de perdas.</li>
</ul>
<p>Cada fusão fica registada — caixa, bandeja, fibra e perda medida — para que, numa avaria futura, se compare o traçado novo com o original.</p>

<h2 id="erros">Os erros que mais estragam uma fusão</h2>
<ul>
<li><strong>Sujidade.</strong> Pó ou resíduos na fibra, nos sulcos em V ou nas lentes da máquina dão perdas altas e bolhas.</li>
<li><strong>Clivagem má.</strong> Lâmina gasta ou fibra mal assente na clivadora dão faces inclinadas ou lascadas.</li>
<li><strong>Elétrodos gastos ou arco por calibrar.</strong> A energia do arco varia com o desgaste, a altitude e a humidade; a calibração regular do arco evita fusões fracas.</li>
<li><strong>Programa de fusão errado.</strong> Fibras de tipos diferentes pedem parâmetros diferentes.</li>
<li><strong>Arrumação apertada.</strong> Uma fibra dobrada abaixo do raio mínimo na bandeja perde por curvatura — mais a 1550 nm do que a 1310 nm — mesmo com a fusão perfeita.</li>
</ul>

<h2 id="faq">Perguntas frequentes</h2>
<h3>Quanto deve perder uma fusão de fibra ótica?</h3>
<p>Em fibra monomodo, uma fusão bem executada fica tipicamente abaixo de 0,1 dB, e muitas ficam entre 0,02 e 0,05 dB. O limite que conta é o definido no projeto ou no caderno de encargos do operador, e é com ele que a medição final se compara.</p>
<h3>A perda estimada pela máquina de fusão é suficiente?</h3>
<p>Não. A máquina calcula uma estimativa a partir da imagem das fibras alinhadas. É útil para refazer logo uma fusão má, mas a aceitação faz-se com medição: OTDR nos dois sentidos para cada fusão e medidor de potência para a perda total da ligação.</p>
<h3>Porque se mede a fusão nos dois sentidos?</h3>
<p>Porque duas fibras com diâmetros de campo modal ligeiramente diferentes fazem o OTDR mostrar, num sentido, uma perda exagerada e, no outro, um ganho aparente. Só a média das duas medições dá o valor real da fusão.</p>
<h3>Fusão ou conector mecânico: qual escolher?</h3>
<p>A fusão tem menor perda, quase nenhuma reflexão e é permanente, por isso é a regra em troços de rede e em caixas de junção. Os conectores e as uniões mecânicas usam-se onde é preciso ligar e desligar, ou em reparações provisórias.</p>

<h2 id="conclusao">Conclusão</h2>
<p>Uma fusão bem feita não se vê no fim da obra. Vê-se na margem que a rede guarda, no relatório que a documenta e nas avarias que não acontecem. O método é sempre o mesmo: preparar, limpar, clivar, fundir, verificar e registar — em cada fibra, em cada caixa de junção.</p>
<p>A Império Global constrói, expande e mantém redes de fibra ótica em Portugal e na Bélgica, com equipas próprias e medição documentada em cada entrega. <a href="../contacto.html">Fale connosco</a>.</p>
<p><strong>Leitura relacionada:</strong> <a href="otdr-como-ler-relatorio.html">OTDR: o que mostra e como ler um relatório de fibra ótica</a> — como se lê cada fusão no traçado.</p>
`,
      },
    },
  },
  {
    slug: 'otdr-como-ler-relatorio',
    cat: 'fibra',
    date: '2026-10-30',
    cover: 'otdr-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'OTDR: o que mostra e como ler um relatório de fibra ótica',
        desc: 'O que um OTDR mede numa rede de fibra ótica, o que significa cada evento do traçado e como ler o relatório para aceitar ou rejeitar uma ligação.',
        excerpt: 'O que o traçado de um OTDR mostra, o que significa cada evento e como ler o relatório antes de aceitar uma rede.',
        faq: [
          { q:'OTDR ou medidor de potência: qual é o essencial?', a:'Os dois, com funções diferentes. O medidor de potência com fonte ótica mede a perda total real de cada ligação e é a base da certificação. O OTDR mostra onde a perda acontece e serve para diagnosticar e documentar cada evento.' },
          { q:'Porque se mede a 1310 nm e a 1550 nm?', a:'Porque os eventos reagem de forma diferente a cada comprimento de onda. Uma curvatura apertada perde muito mais a 1550 nm do que a 1310 nm; uma fusão perde o mesmo nos dois. Comparar as duas medições permite distinguir uma coisa da outra.' },
          { q:'O que é a zona morta e porque importa a bobina de lançamento?', a:'A zona morta é o troço inicial em que a reflexão do conector do equipamento cega o OTDR. A bobina de lançamento — uma fibra de comprimento conhecido entre o equipamento e a rede — afasta o primeiro conector da rede dessa zona, para que seja medido.' },
          { q:'Uma rede nova precisa de relatório OTDR?', a:'Para aceitação formal, sim: além da certificação de perda, o relatório OTDR documenta cada fusão e conector e fica como referência de base. Numa avaria futura, compara-se o traçado novo com o original e vê-se de imediato o que mudou.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>O OTDR envia impulsos de luz pela fibra e mede o que regressa. O traçado mostra onde a fibra perde ou reflete luz, e a que distância.</li>
<li>Cada evento tem três números: distância, perda e refletância. É a tabela de eventos que se lê, não só o gráfico.</li>
<li>Um relatório aceita-se comparando a perda total com o orçamento de perdas do projeto, e medindo nos dois sentidos.</li>
<li>O OTDR localiza; o medidor de potência valida. Numa certificação completa usam-se os dois.</li>
</ul></div>

<p class="lead">Um traçado de OTDR parece um eletrocardiograma da fibra. E, tal como um, não serve de nada a quem não o sabe ler. Um OTDR (reflectómetro ótico no domínio do tempo) mede a luz que regressa ao longo da fibra e converte-a num gráfico de perda em função da distância. Ler o relatório é identificar cada evento — fusão, conector, curvatura, fim de fibra —, verificar a perda de cada um e confirmar que o total cabe no orçamento de perdas definido em projeto.</p>

<h2 id="o-que-mede">O que o OTDR mede</h2>
<p>O equipamento lança um impulso curto de luz e escuta. Uma pequena fração da luz é devolvida de forma contínua pela própria fibra (retrodifusão de Rayleigh); nos conectores e nas quebras há reflexões mais fortes (reflexões de Fresnel). Como a velocidade da luz na fibra é conhecida através do índice de refração, o tempo que a luz demora a voltar converte-se em distância.</p>
<p>O resultado é uma linha descendente: a inclinação é a atenuação da fibra, em dB/km; cada degrau é um evento que perde luz; cada pico é um evento que a reflete.</p>
<p>Dois parâmetros condicionam tudo o resto. O comprimento de onda — medir a 1310 nm e a 1550 nm dá informação diferente, e 1625 nm usa-se em redes em serviço. E a largura do impulso: quanto mais curto, mais resolução para separar eventos próximos, mas menos alcance.</p>

<h2 id="cinco-eventos">Ler o traçado: os cinco eventos</h2>
<ul>
<li><strong>Início e zona morta.</strong> Logo após o conector do equipamento há um troço em que o OTDR está saturado pela reflexão e não vê nada. É por isso que se mede com uma bobina de lançamento: afasta o primeiro conector da rede para fora da zona morta.</li>
<li><strong>Fusão.</strong> Degrau pequeno, sem reflexão. Valor de referência corrente: até 0,1 dB.</li>
<li><strong>Conector.</strong> Degrau com pico refletivo. Referência corrente: até 0,5 dB por par de conectores, com refletância dentro do limite do tipo de polimento.</li>
<li><strong>Curvatura ou esmagamento.</strong> Perda sem reflexão, maior a 1550 nm do que a 1310 nm. Esta diferença entre comprimentos de onda é a assinatura de uma macrocurvatura.</li>
<li><strong>Fim de fibra ou quebra.</strong> Pico forte seguido de ruído, se a extremidade for limpa; queda abrupta sem reflexão, se a quebra for irregular.</li>
</ul>
<p>A inclinação entre eventos deve corresponder à atenuação esperada da fibra. Para fibra monomodo G.652, os valores de referência andam à volta de 0,35 dB/km a 1310 nm e 0,2 dB/km a 1550 nm.</p>

<h2 id="relatorio">O relatório: o que tem de constar</h2>
<p>Um relatório de OTDR que serve para aceitar uma rede tem de permitir a outra pessoa repetir a medição e chegar ao mesmo resultado. Por isso inclui:</p>
<ul>
<li>identificação da fibra, do cabo e do sentido de medição;</li>
<li>parâmetros: comprimento de onda, largura de impulso, alcance e índice de refração usado;</li>
<li>tabela de eventos: distância, tipo, perda, refletância e perda acumulada;</li>
<li>perda total e comprimento da ligação;</li>
<li>comparação com os limiares definidos em projeto, com resultado de aprovado ou reprovado por fibra;</li>
<li>data, equipamento e operador.</li>
</ul>
<p>Um ponto que separa um relatório sério de um relatório decorativo: a medição nos dois sentidos. Quando duas fibras unidas por fusão têm diâmetros de campo modal ligeiramente diferentes, o OTDR mostra num sentido uma perda exagerada e no outro um ganho aparente. Só a média das duas medições dá o valor real da fusão.</p>

<blockquote>O OTDR diz onde está o problema. O medidor de potência diz se a ligação passa. Confundir os dois é a origem de muitas discussões na aceitação de uma rede.</blockquote>

<h2 id="erros">Erros que invalidam um relatório</h2>
<ul>
<li><strong>Medir sem bobina de lançamento.</strong> O primeiro conector da rede fica escondido na zona morta e nunca é avaliado.</li>
<li><strong>Largura de impulso desadequada.</strong> Com impulsos longos, dois eventos próximos aparecem como um só; com impulsos demasiado curtos, o fim da fibra perde-se no ruído.</li>
<li><strong>Índice de refração errado.</strong> Todas as distâncias do relatório ficam deslocadas, e a localização de uma avaria futura também.</li>
<li><strong>Aceitar só com o OTDR.</strong> A certificação de referência (Tier 1) faz-se com medidor de potência e fonte ótica, que medem a perda real de inserção. O OTDR é a camada seguinte (Tier 2): caracteriza cada evento, mas não substitui a primeira.</li>
<li><strong>Limiares definidos depois da medição.</strong> O critério de aceitação vem do orçamento de perdas do projeto, antes de ligar o equipamento. Se se define depois, o relatório aprova tudo.</li>
</ul>

<h2 id="perguntas-frequentes">Perguntas frequentes</h2>
<h3>OTDR ou medidor de potência: qual é o essencial?</h3>
<p>Os dois, com funções diferentes. O medidor de potência com fonte ótica mede a perda total real de cada ligação e é a base da certificação. O OTDR mostra onde a perda acontece e serve para diagnosticar e documentar cada evento.</p>
<h3>Porque se mede a 1310 nm e a 1550 nm?</h3>
<p>Porque os eventos reagem de forma diferente a cada comprimento de onda. Uma curvatura apertada perde muito mais a 1550 nm do que a 1310 nm; uma fusão perde o mesmo nos dois. Comparar as duas medições permite distinguir uma coisa da outra.</p>
<h3>O que é a zona morta e porque importa a bobina de lançamento?</h3>
<p>A zona morta é o troço inicial em que a reflexão do conector do equipamento cega o OTDR. A bobina de lançamento — uma fibra de comprimento conhecido entre o equipamento e a rede — afasta o primeiro conector da rede dessa zona, para que seja medido.</p>
<h3>Uma rede nova precisa de relatório OTDR?</h3>
<p>Para aceitação formal, sim: além da certificação de perda, o relatório OTDR documenta cada fusão e conector e fica como referência de base. Numa avaria futura, compara-se o traçado novo com o original e vê-se de imediato o que mudou.</p>

<h2 id="conclusao">Conclusão</h2>
<p>Um relatório de OTDR não é um gráfico bonito para anexar à entrega. É a prova de que cada fusão, cada conector e cada troço da fibra estão dentro do que o projeto previu — e a referência com que se vai comparar a rede durante toda a sua vida.</p>
<p>Ler bem o traçado é a diferença entre aceitar uma rede e aceitar um ficheiro.</p>
<p>A Império Global executa a construção, a certificação e a manutenção de redes de fibra ótica, com medição documentada em cada entrega.</p>
<p><strong>Leitura relacionada:</strong> <a href="survey-projeto-redes-ftth.html">Survey e projeto de redes FTTH: o que deve incluir</a> — onde nasce o orçamento de perdas com que o relatório se compara.</p>
`,
      },
    },
  },
  {
    slug: 'survey-projeto-redes-ftth',
    cat: 'projeto',
    date: '2026-10-16',
    cover: 'survey-projeto-ftth-cover.jpg', coverW: 1200, coverH: 630,
    langs: {
      pt: {
        title: 'Survey e projeto de redes FTTH: o que deve incluir',
        desc: 'Saiba o que deve incluir o survey e projeto de uma rede FTTH: levantamento no terreno, traçado, divisão ótica, reservas de cabo e orçamento de perdas.',
        excerpt: 'O que levantar no terreno e o que decidir no projeto antes de construir uma rede FTTH.',
        faq: [
          { q:'Qual é a diferença entre survey e projeto?', a:'O survey é o levantamento no terreno: regista o que existe e em que estado. O projeto usa esse levantamento para decidir como a rede vai ser construída, com traçado, materiais e cálculos definidos.' },
          { q:'A cartografia existente não chega para projetar?', a:'É um bom ponto de partida, mas não substitui a verificação no local. Os registos nem sempre refletem o estado atual das condutas, dos apoios ou das fachadas, e essas diferenças só aparecem no terreno.' },
          { q:'Porque é que o orçamento de perdas entra logo no projeto?', a:'Porque determina se cada ligação vai funcionar com margem suficiente. Calculá-lo antes de construir permite ajustar o traçado ou a divisão ótica no papel, em vez de corrigir depois da instalação.' },
          { q:'O survey e projeto também se aplicam à expansão de redes existentes?', a:'Sim. Numa expansão, o levantamento inclui a capacidade disponível nas caixas e nos cabos já instalados, para que a nova rede se integre na existente sem conflitos de identificação ou de espaço.' },
        ],
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>O survey é o levantamento no terreno que confirma o que a cartografia não mostra: condutas disponíveis, estado dos apoios, acessos e pontos a servir.</li>
<li>O projeto transforma esse levantamento em decisões: traçado, cabos, divisão ótica, caixas de junção, reservas de cabo e orçamento de perdas.</li>
<li>Um projeto completo reduz alterações em obra e encurta o tempo de reparação ao longo da vida da rede.</li>
<li>Antes de construir, cada fibra deve ter origem, destino e perda prevista definidos no papel.</li>
</ul></div>

<p class="lead">Corrigir um traçado no papel custa umas horas de desenho. Corrigi-lo com a vala aberta custa obra parada. Um survey e projeto de rede FTTH deve incluir o levantamento físico da infraestrutura disponível (condutas, câmaras de visita, postes e fachadas) e dos pontos a servir. A partir daí, define o traçado, a arquitetura de divisão ótica, a localização das caixas de junção e de distribuição, as reservas de cabo e o orçamento de perdas de cada ligação.</p>

<h2 id="survey">O survey: confirmar no terreno o que o mapa não mostra</h2>
<p>A cartografia e os cadastros de infraestruturas existentes são o ponto de partida de qualquer projeto. Mas descrevem a rede como foi registada, não necessariamente como está hoje.</p>
<p>Uma conduta pode estar ocupada ou obstruída. Uma câmara de visita pode ter ficado sob uma rampa de garagem. Um poste pode já não ter capacidade para mais um cabo. Uma fachada pode ter sido renovada desde o último registo.</p>
<p>O survey existe para responder a estas perguntas antes de a obra começar. Uma equipa percorre o traçado previsto, abre câmaras, verifica apoios e regista o que encontra, troço a troço.</p>

<h2 id="levantar">O que um survey de rede FTTH deve levantar</h2>
<p>Um levantamento útil para o projetista cobre, no mínimo, seis frentes:</p>
<ul>
<li><strong>Infraestrutura subterrânea:</strong> condutas existentes, taxa de ocupação, estado e continuidade; câmaras de visita e respetivo acesso.</li>
<li><strong>Infraestrutura aérea:</strong> postes e apoios, estado de conservação, cabos já instalados e espaço disponível.</li>
<li><strong>Fachadas e entradas de edifício:</strong> percursos possíveis para o cabo, pontos de fixação e existência de tubagem ou infraestruturas de telecomunicações no edifício.</li>
<li><strong>Pontos a servir:</strong> moradas, número de fogos por edifício e construções previstas que já sejam conhecidas.</li>
<li><strong>Condicionantes:</strong> travessias de estradas, linhas férreas ou cursos de água, e zonas que exijam licenciamento ou condicionamento de trânsito.</li>
<li><strong>Registo:</strong> fotografias georreferenciadas e notas por ponto, para que o projetista veja o que a equipa viu.</li>
</ul>
<p>Este último ponto faz a diferença. Um survey bem documentado permite tomar decisões no gabinete sem voltar ao terreno para tirar dúvidas.</p>

<h2 id="projeto">Do levantamento ao projeto: as decisões que ficam escritas</h2>
<p>Com o levantamento fechado, o projeto define como a rede vai ser construída. Cada decisão fica registada, para que a equipa de obra execute sem ter de interpretar.</p>
<ul>
<li><strong>Traçado e tipo de construção:</strong> aéreo, subterrâneo em conduta existente, nova conduta ou fachada, decidido troço a troço.</li>
<li><strong>Arquitetura de divisão ótica:</strong> onde ficam os divisores (splitters) e com que níveis de divisão, numa solução centralizada ou em cascata.</li>
<li><strong>Dimensionamento dos cabos:</strong> número de fibras por troço, com margem para crescimento da procura.</li>
<li><strong>Caixas de junção e de distribuição:</strong> localização, capacidade e acesso para manutenção.</li>
<li><strong>Reservas de cabo:</strong> comprimento deixado em pontos estratégicos para futuras fusões e reparações.</li>
<li><strong>Orçamento de perdas:</strong> soma da atenuação da fibra, das fusões, dos conectores e dos divisores em cada percurso, comparada com o limite admitido pelo equipamento ativo.</li>
<li><strong>Identificação:</strong> numeração de cabos e fibras segundo o código de cores EIA/TIA-598, para que a documentação corresponda ao que fica instalado.</li>
</ul>

<blockquote>Um bom projeto é aquele que a equipa de obra consegue executar sem ter de o reinventar no terreno.</blockquote>

<h2 id="poupa">O que um projeto completo poupa depois da entrega</h2>
<p>O valor de um projeto rigoroso não se esgota na construção. Acompanha a rede durante toda a vida útil.</p>
<p><strong>Na construção</strong>, reduz alterações de traçado, pedidos de licença repetidos e deslocações desnecessárias. Os materiais podem ser preparados com antecedência e com as quantidades certas, o que simplifica a logística de obra.</p>
<p><strong>Na certificação</strong>, o orçamento de perdas calculado em projeto é a referência com que se comparam os ensaios de aceitação. Se uma ligação medida se afasta do valor previsto, há um ponto concreto a verificar.</p>
<p><strong>Na manutenção</strong>, a documentação e as reservas de cabo encurtam o caminho entre o alarme e a reparação. A equipa sabe que fibra procurar, em que caixa e com que folga de cabo pode trabalhar.</p>

<h2 id="perguntas-frequentes">Perguntas frequentes</h2>
<h3>Qual é a diferença entre survey e projeto?</h3>
<p>O survey é o levantamento no terreno: regista o que existe e em que estado. O projeto usa esse levantamento para decidir como a rede vai ser construída, com traçado, materiais e cálculos definidos.</p>
<h3>A cartografia existente não chega para projetar?</h3>
<p>É um bom ponto de partida, mas não substitui a verificação no local. Os registos nem sempre refletem o estado atual das condutas, dos apoios ou das fachadas, e essas diferenças só aparecem no terreno.</p>
<h3>Porque é que o orçamento de perdas entra logo no projeto?</h3>
<p>Porque determina se cada ligação vai funcionar com margem suficiente. Calculá-lo antes de construir permite ajustar o traçado ou a divisão ótica no papel, em vez de corrigir depois da instalação.</p>
<h3>O survey e projeto também se aplicam à expansão de redes existentes?</h3>
<p>Sim. Numa expansão, o levantamento inclui a capacidade disponível nas caixas e nos cabos já instalados, para que a nova rede se integre na existente sem conflitos de identificação ou de espaço.</p>

<h2 id="conclusao">Conclusão</h2>
<p>O survey e o projeto são as fases menos visíveis de uma rede FTTH e as que mais condicionam tudo o que vem depois. Um levantamento completo evita surpresas na obra. Um projeto rigoroso dá à construção, à certificação e à manutenção a mesma referência.</p>
<p>Construir bem começa por saber exatamente o que se vai construir.</p>
<p>A Império Global presta serviços de survey e projeto, construção de redes e manutenção de infraestruturas de telecomunicações, do levantamento inicial à rede em serviço.</p>
<p><strong>Leitura relacionada:</strong> <a href="manutencao-corretiva-fibra-otica.html">Manutenção corretiva em redes de fibra ótica: quando é a opção certa</a> — o que a capacidade de resposta exige da rede construída.</p>
`,
      },
    },
  },
  {
    slug: 'manutencao-preventiva-fibra-otica',
    cat: 'manutencao',
    date: '2026-07-21',
    cover: 'manutencao-preventiva-cover.jpg',
    langs: {
      pt: {
        title: 'Manutenção preventiva em redes de fibra ótica: quando compensa',
        desc: 'Que indicadores justificam investir em manutenção preventiva numa rede de fibra ótica e como avaliar se o programa compensa face ao custo das falhas.',
        excerpt: 'Os indicadores que justificam a manutenção preventiva em fibra ótica e um modelo simples para avaliar se o programa compensa.',
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>A preventiva atua antes da falha: inspeções, medições e substituições programadas.</li>
<li>Justifica-se quando o custo esperado da falha excede o custo do programa preventivo.</li>
<li>Decidem quatro indicadores: SLA contratado, custo da indisponibilidade, idade do traçado e exposição externa.</li>
<li>A mesma rede pode justificar preventiva no backbone e não a justificar num troço terminal.</li>
</ul></div>

<p class="lead">Antecipar uma falha custa dinheiro. Deixá-la acontecer também. Este artigo trata do primeiro lado dessa conta: que indicadores dizem a um gestor de rede que vale a pena investir em manutenção preventiva, e como avaliar se o programa se paga.</p>

<h2 id="duas-logicas">Preventiva e corretiva: duas lógicas distintas</h2>
<p>A manutenção corretiva atua depois da falha: uma avaria interrompe o serviço e a equipa desloca-se para localizar e reparar o troço afetado. A manutenção preventiva atua antes: inspeções, medições e substituições programadas que procuram evitar a falha ou detetá-la na fase inicial, quando o custo de intervenção ainda é baixo.</p>
<p>A distinção não é meramente terminológica. Cada abordagem tem uma estrutura de custos, um perfil de risco e implicações contratuais próprias — sobretudo quando a rede suporta serviços críticos com níveis de serviço (SLA) associados à disponibilidade. Tratar as duas como opostas é um erro: na prática, uma rede bem gerida combina-as, aplicando cada uma ao segmento onde compensa.</p>

<h2 id="indicadores">Indicadores que justificam a preventiva</h2>
<p>A decisão de investir em manutenção preventiva depende de indicadores mensuráveis, entre os quais:</p>
<ul>
<li><strong>Disponibilidade contratada.</strong> Quanto mais exigente for o SLA, menor é a tolerância a falhas não planeadas — e maior o valor de as antecipar.</li>
<li><strong>Custo da indisponibilidade.</strong> Inclui penalizações contratuais, perda de serviço a jusante e a mobilização de equipas em regime de urgência, tipicamente mais cara do que uma intervenção planeada.</li>
<li><strong>Idade e histórico do traçado.</strong> Troços mais antigos, com juntas e caixas sujeitas a infiltração, apresentam maior probabilidade de degradação progressiva.</li>
<li><strong>Exposição a fatores externos.</strong> Obras de terceiros, roedores, humidade e esforços mecânicos são causas frequentes de degradação que a inspeção periódica deteta cedo.</li>
</ul>
<p>A regra de decisão é direta: quando o custo esperado da falha — a probabilidade de ocorrer multiplicada pelo seu impacto — excede o custo do programa preventivo, a preventiva justifica-se economicamente.</p>

<blockquote>A pergunta não é "preventiva ou corretiva?", mas "que parte da rede justifica preventiva e com que frequência?".</blockquote>

<h2 id="modelo-custo">Um modelo simples de custo</h2>
<p>Sem entrar em modelação complexa, é útil raciocinar em três parcelas. A primeira é o custo do programa preventivo: mão de obra de inspeção, medições e substituições programadas. A segunda é o custo esperado das falhas residuais que a preventiva não elimina. A terceira é o custo das falhas num cenário puramente corretivo, incluindo penalizações e intervenções de urgência.</p>
<p>A preventiva compensa quando a soma das duas primeiras parcelas é inferior à terceira. Este raciocínio explica por que a mesma rede pode justificar preventiva no backbone e corretiva num troço terminal de baixa criticidade: muda o impacto da falha, muda a conclusão.</p>

<h2 id="conclusao">Conclusão</h2>
<p>A manutenção preventiva não se justifica por princípio, justifica-se por conta. Onde o SLA é exigente, o custo da indisponibilidade é alto e o traçado está exposto, o programa preventivo paga-se. Onde esses fatores são baixos, o mesmo programa é despesa sem retorno — e a resposta certa é outra.</p>
<p><strong>Leitura relacionada:</strong> <a href="manutencao-corretiva-fibra-otica.html">Manutenção corretiva em redes de fibra ótica: quando é a opção certa</a> — o outro lado da decisão, e o que a torna viável.</p>
`,
      },
    },
  },
  {
    slug: 'manutencao-corretiva-fibra-otica',
    cat: 'manutencao',
    date: '2026-07-21',
    cover: 'manutencao-corretiva-cover.jpg',
    langs: {
      pt: {
        title: 'Manutenção corretiva em redes de fibra ótica: quando é a opção certa',
        desc: 'Em que troços de uma rede de fibra ótica a manutenção corretiva minimiza o custo total, e por que o tempo de reposição decide se é uma escolha ou uma exposição a risco.',
        excerpt: 'Onde a manutenção corretiva minimiza o custo total numa rede de fibra ótica — e por que tudo depende do tempo de reposição.',
        body: `
<div class="tldr"><strong>Em 30 segundos</strong>
<ul>
<li>A corretiva não é a opção pobre: em troços de baixa criticidade minimiza o custo total.</li>
<li>Tudo depende do tempo de reposição (MTTR): equipas, viaturas e materiais prontos.</li>
<li>Sem capacidade de resposta, a corretiva deixa de ser uma escolha e passa a ser exposição a risco.</li>
<li>A segmentação do traçado por criticidade evita sobreinvestir e evita expor o que não devia estar exposto.</li>
</ul></div>

<p class="lead">Nem todos os troços de uma rede merecem um programa de inspeção. Este artigo trata do outro lado da decisão: onde a manutenção corretiva é a escolha economicamente certa, e qual é a condição sem a qual deixa de o ser.</p>

<h2 id="corretiva-racional">Quando a corretiva é a opção racional</h2>
<p>A manutenção preventiva não é universalmente superior. Em troços de baixa criticidade, com SLA folgado e baixo custo de indisponibilidade, o investimento em inspeção programada pode não compensar. Nesses casos, uma estratégia essencialmente corretiva minimiza o custo total — desde que a capacidade de resposta esteja garantida.</p>
<p>O fator determinante é o tempo de reposição (MTTR). Uma organização com equipas, viaturas e materiais prontos consegue reparar avarias com rapidez suficiente para que o impacto de uma abordagem corretiva se mantenha aceitável. Sem essa capacidade de resposta, a corretiva deixa de ser uma escolha racional e passa a ser exposição a risco.</p>

<blockquote>A corretiva só é uma decisão quando existe capacidade de resposta. Sem ela, é apenas o nome que se dá a esperar pela avaria.</blockquote>

<h2 id="criterios">Um enquadramento prático de decisão</h2>
<p>Na prática, as redes segmentam o traçado por criticidade:</p>
<ul>
<li><strong>Troços críticos</strong> (backbone, ligações a nós importantes, clientes com SLA exigente): preventiva com medição periódica e, quando se justifica, monitorização contínua.</li>
<li><strong>Troços intermédios:</strong> inspeção preventiva com menor frequência, orientada por histórico e por fatores de exposição.</li>
<li><strong>Troços de baixa criticidade:</strong> abordagem corretiva, sustentada por capacidade de resposta rápida.</li>
</ul>
<p>Esta segmentação evita dois erros simétricos: sobreinvestir em preventiva onde não compensa e expor a corretiva troços cuja falha tem custo elevado.</p>

<h2 id="conclusao">Conclusão</h2>
<p>Preventiva e corretiva não são alternativas mutuamente exclusivas, mas ferramentas para segmentos diferentes da mesma rede. A decisão assenta em indicadores mensuráveis — disponibilidade contratada, custo da indisponibilidade, criticidade do troço e capacidade de resposta — e não em preferências genéricas.</p>
<p><strong>Leitura relacionada:</strong> <a href="manutencao-preventiva-fibra-otica.html">Manutenção preventiva em redes de fibra ótica: quando compensa</a> — o outro lado da decisão.</p>
`,
      },
    },
  },
];
// Artigos com data futura ficam agendados: só entram no site a partir do dia indicado (hora de Lisboa).
const TODAY = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
const ARTICLES = ALL_ARTICLES.filter(a => a.date <= TODAY);

/* =====================================================================
   GERAÇÃO
   ===================================================================== */
let count = 0;
for (const lang of LANGS) {
  const S = STRINGS[lang];

  for (const page of PAGES) {
    const up = upForPage(lang, page);
    const html = head(lang, page, S, up) + header(lang, page, S, up) + BODY[page](lang, S, up) + footer(lang, S, up) + '\n';
    let outPath;
    if (page === 'blog') outPath = ROOT + (lang === 'pt' ? 'blog/index.html' : `${lang}/blog/index.html`);
    else if (page === 'index') outPath = ROOT + (lang === 'pt' ? 'index.html' : `${lang}/index.html`);
    else outPath = ROOT + pathFor(lang, page).replace(/^\//, '');
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    count++;
  }
}

/* -------------------------------------------------- Artigos do blog (páginas individuais) */
for (const art of ARTICLES) {
  for (const lang of LANGS) {
    if (!art.langs[lang]) continue;             // só gera idiomas que existem
    const S = STRINGS[lang];
    const up = upFor(lang) + '../';             // artigos vivem em /blog/ (ou /en/blog/)
    const html = headArticle(lang, art, S, up) + header(lang, 'blog', S, up, { active: 'blog', langsel: articleLangSel(lang, art, up) })
      + bodyArticle(lang, art, S, up) + footer(lang, S, up) + '\n';
    const outPath = ROOT + (lang === 'pt' ? `blog/${art.slug}.html` : `${lang}/blog/${art.slug}.html`);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, html);
    count++;
  }
}
console.log(`Gerado(s) ${count} ficheiro(s) HTML (${LANGS.length} idiomas × ${PAGES.length} páginas).`);

/* -------------------------------------------------- sitemap.xml (automático) */
const SITEMAP_PAGES = PAGES.filter(p => p !== 'e404');
const pageUrls = SITEMAP_PAGES.map(page => {
  const alts = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${BASE + pathFor(l, page)}"/>`).join('\n');
  return `  <url>\n    <loc>${BASE + pathFor('pt', page)}</loc>\n${alts}\n  </url>`;
}).join('\n');
const artUrls = ARTICLES.map(art => {
  const avail = LANGS.filter(l => art.langs[l]);
  const loc = BASE + articleUrl(avail[0], art);
  const alts = avail.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${BASE + articleUrl(l, art)}"/>`).join('\n');
  return `  <url>\n    <loc>${loc}</loc>\n${alts}\n  </url>`;
}).join('\n');
const urls = pageUrls + '\n' + artUrls;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Gerado automaticamente por build.mjs. Não editar à mão. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
writeFileSync(ROOT + 'sitemap.xml', sitemap);
console.log(`sitemap.xml atualizado (${SITEMAP_PAGES.length} páginas × ${LANGS.length} idiomas).`);
