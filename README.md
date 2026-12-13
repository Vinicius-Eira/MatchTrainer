# MatchTrainer

**A plataforma inteligente que conecta alunos ao personal trainer ideal via Match e automatiza treinos, bioimpedância, evolução e cobranças com IA.**

[Site oficial](https://matchtrainer.com.br) · [Termos de Uso](https://matchtrainer.com.br/termos) · [Política de Privacidade](https://matchtrainer.com.br/privacidade) · [Excluir Conta](https://matchtrainer.com.br/excluir-conta)

---

## Sumário

- [Visão Geral](#visão-geral)
- [Funcionalidades Principais](#funcionalidades-principais)
- [Planos e Monetização](#planos-e-monetização)
- [Stack Tecnológica](#stack-tecnológica)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Como Rodar Localmente e Gerar Builds](#como-rodar-localmente-e-gerar-builds)
- [Segurança e Conformidade (LGPD)](#segurança-e-conformidade-lgpd)

---

## Visão Geral

O MatchTrainer é uma plataforma mobile (Android e iOS) e um marketplace de duas pontas que conecta **Personal Trainers** e **Alunos**, com gestão completa de treinos, evolução e pagamentos.

- **Para o personal:** um CRM completo para captar alunos, prescrever treinos, acompanhar evolução e controlar recebimentos.
- **Para o aluno:** um Match com o profissional certo para o seu objetivo e um app simples para executar treinos e registrar cargas.

| Item | Valor |
|---|---|
| Nome do app | MatchTrainer |
| Versão | 1.0.0 |
| Pacote Android / Bundle iOS | `com.vsantzz.matchtrainer` |
| Scheme de deep link | `matchtrainer://` |
| Expo SDK | 58 |

---

## Funcionalidades Principais

### Personal Trainers

- **Gestão de carteira e vagas:** controle de alunos ativos e convites pendentes, com limite de vagas por plano validado no banco.
- **Prescrição de treinos:** criador de treinos, biblioteca de exercícios e presets reutilizáveis.
- **IA aplicada ao dia a dia:** geração de treinos com IA, importação de fichas por PDF e leitura automática de bioimpedância.
- **Avaliação física:** formulário de bioimpedância, adipometria e importação de avaliações em CSV.
- **Controle financeiro:** painel de recebimentos, lembretes de cobrança via WhatsApp e exportação de relatórios em PDF.
- **Vitrine verificada:** perfil público com verificação de CREF, resultados, depoimentos e redes sociais.
- **Boost de visibilidade:** destaque temporário no Match para atrair mais alunos.

### Alunos

- **Algoritmo de Match:** recomendação de personais por objetivo, condições de saúde (anamnese) e localização.
- **Execução guiada de treinos:** sessão de treino passo a passo, com registro de cargas e treino rápido.
- **Histórico de evolução:** progresso de força, medidas corporais e histórico de bioimpedância.
- **Avaliações:** o aluno avalia o personal, alimentando a reputação da vitrine.

---

## Planos e Monetização

Assinaturas e compras avulsas são processadas pelas lojas (Google Play e App Store) via RevenueCat.

| Plano | Mensal | Anual |
|---|---|---|
| **Free** | Grátis | Grátis |
| **Personal Pro** | R$ 39,90/mês | R$ 249,90/ano |
| **Personal Elite** | R$ 79,90/mês | R$ 359,90/ano |
| **Aluno Pro** | R$ 14,90/mês | R$ 99,90/ano |
| **Boost avulso (7 dias)** | R$ 24,90 (compra única) | Não se aplica |

### Cotas principais

| Plano | Vagas de alunos | Créditos de IA/mês | Boosts inclusos/mês |
|---|---|---|---|
| Personal Free | 3 | 3 | 0 |
| Personal Trial | 5 | 12 | 0 |
| Personal Pro | 20 | 80 | 0 (Boost avulso disponível) |
| Personal Elite | Ilimitadas | 250 | 2 |
| Aluno Pro | Não se aplica | 15 | Não se aplica |

> As cotas são aplicadas no servidor (funções `limite_alunos_personal`, `ai_cota_mensal` e `get_my_entitlements`). A fonte da verdade são as migrations em `supabase/migrations/`.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| App mobile | Expo (SDK 58) / React Native, Expo Router |
| Linguagem | TypeScript |
| Estado | Zustand e React Context |
| Back-end | Supabase: PostgreSQL, Auth, Storage, Edge Functions (Deno) e RLS |
| IA | Edge Functions com Google Gemini |
| Pagamentos | RevenueCat (Google Play / App Store) |
| E-mails transacionais | Resend |
| Build e distribuição | EAS Build |

---

## Estrutura de Pastas

```text
MatchTrainer/
├── src/
│   ├── assets/          ícones, splash e imagens
│   ├── components/      componentes reutilizáveis (ai, exercise, feed, planos, training, ui...)
│   ├── constants/       dados estáticos de onboarding
│   ├── contexts/        contexto de entitlements (plano e cotas)
│   ├── data/            catálogo de exercícios e repositórios
│   ├── domain/          regras de negócio (avaliação física, entidades, training engine)
│   ├── hooks/           hooks customizados
│   ├── routes/          navegação do app
│   ├── screens/
│   │   ├── app/         chat e mensagens
│   │   ├── auth/        login, cadastro e senha
│   │   ├── billing/     planos e assinatura
│   │   ├── onboarding/  setup de aluno e de personal
│   │   ├── personal/    CRM, financeiro, gestão de alunos, criador de treinos, perfil
│   │   └── user/        anamnese, dashboard, feed/Match, treinos, progresso, perfil
│   ├── services/        auth, billing, bioimpedância, contrato, CREF, CSV, geocoding, LGPD, match, PDF, storage, treino
│   ├── shared/          schemas e utilitários compartilhados
│   ├── store/           stores Zustand
│   ├── theme/           tema e design tokens
│   ├── types/           tipagens globais
│   └── utils/           funções utilitárias (inclui finanças)
├── supabase/
│   ├── functions/
│   │   ├── _shared/                código compartilhado entre funções
│   │   ├── ai-dor/                 análise de relatos de dor
│   │   ├── ai-orchestrator/        orquestração de chamadas de IA
│   │   ├── AI-Treino/              geração de treinos com IA
│   │   ├── analisar-contrato-ia/   análise de contratos
│   │   ├── consultor-business-ia/  consultor de negócio do personal
│   │   ├── delete-user-account/    exclusão definitiva de conta (LGPD)
│   │   ├── event-consumer/         consumidor de eventos
│   │   ├── ia-consultoria/         consultoria com IA
│   │   ├── ler-bioimpedancia/      leitura de bioimpedância por IA
│   │   ├── llm-orchestrator/       orquestração de LLMs
│   │   ├── revenuecat-webhook/     sincronização de assinaturas
│   │   └── verificar-cref-ia/      verificação de CREF
│   └── migrations/      schema, RLS, cotas e regras de planos
├── legal-pages/         páginas públicas (termos, privacidade, excluir conta)
├── app.json             configuração do Expo
├── eas.json             perfis de build EAS
└── package.json
```

---

## Como Rodar Localmente e Gerar Builds

### Pré-requisitos

- Node.js (LTS) e npm
- Conta Expo e EAS CLI (`npm install -g eas-cli`)
- Android Studio (emulador) ou Xcode (simulador iOS), ou um dispositivo físico
- Projeto Supabase configurado (Supabase CLI para deploy de functions e migrations)

### Variáveis de ambiente

Crie um arquivo `.env` na raiz (já ignorado pelo Git). **Nunca commite valores reais.**

**App (Expo):**

| Variável | Uso |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (anon) do Supabase |
| `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` | Chave pública do RevenueCat (Android) |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY` | Chave pública do RevenueCat (iOS) |
| `EXPO_PUBLIC_ELITE_WELCOME_VIDEO_URL` | Vídeo de boas-vindas do plano Elite |

**Edge Functions (secrets do Supabase):**

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do projeto |
| `SUPABASE_ANON_KEY` | Chave pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço (somente servidor) |
| `GEMINI_API_KEY` / `GOOGLE_API_KEY` | Acesso aos modelos de IA |
| `REVENUECAT_WEBHOOK_SECRET` | Validação do webhook do RevenueCat |
| `CREF_AUTO_APPROVE` | Controle da aprovação automática de CREF |

### Instalação e execução

```bash
npm install
npx expo start
```

### Checagem de tipos e lint

```bash
npx tsc --noEmit
npm run lint
```

### Builds com EAS

```bash
eas build -p android --profile preview
eas build -p android --profile production
```

| Perfil | Saída |
|---|---|
| `development` | Development client (distribuição interna) |
| `preview` | APK para testes internos |
| `production` | Build de loja com versionamento automático |

---

## Segurança e Conformidade (LGPD)

- **RLS (Row Level Security):** as tabelas sensíveis são protegidas por políticas no PostgreSQL; cada usuário acessa apenas os próprios dados.
- **Travas de cotas e planos no banco:** limites de vagas, créditos de IA, exportações em PDF e Boosts são validados por funções e gatilhos no servidor, nunca apenas no app.
- **Assinaturas verificadas no servidor:** o status do plano é sincronizado pelo webhook do RevenueCat.
- **Segredos fora do cliente:** chaves de IA e a service role ficam somente nos secrets das Edge Functions.
- **Exclusão definitiva de conta:** a Edge Function `delete-user-account` remove a conta e os dados do usuário, atendendo à LGPD e às exigências do Google Play. Também disponível em [matchtrainer.com.br/excluir-conta](https://matchtrainer.com.br/excluir-conta).

---

© MatchTrainer. Todos os direitos reservados.
