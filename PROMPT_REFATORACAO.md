Atue como Arquiteto de Software e Staff Frontend Engineer em React Native (Expo + TypeScript).

REGRA ZERO — ECONOMIA MÁXIMA DE TOKENS (OBRIGATÓRIA):
- NUNCA crie subagentes paralelos, forks ou chamadas simultâneas da ferramenta Task/Agent.
- Execute TUDO de forma estritamente SEQUENCIAL, no agente principal, trabalhando em 1 ÚNICO LOTE PEQUENO por vez (máximo 5 a 8 arquivos por lote).
- Leia apenas os arquivos do lote atual (não releia o repositório inteiro a cada etapa).
- Ao terminar CADA lote, rode `npx tsc --noEmit`, corrija eventuais erros daquele lote, apresente um resumo curto e PARE aguardando minha confirmação para fazer commit e limpar o contexto (`/clear`) antes do próximo lote.

OBJETIVO GERAL:
Padronizar `src/` em lotes pequenos e seguros — SEM alterar lógica de negócio, queries do Supabase, nomes de tabelas/colunas, textos visíveis em português ou strings de navegação:
1. Unificar todos os `Alert.alert` e modais simples customizados (ícone + texto + 1 ou 2 botões) no componente global `FeedbackModal` (`src/components/ui/feedback-modal` — mover de `src/components/AI/FeedbackModal` no Lote 0).
2. Quebrar arquivos grandes para que nenhum arquivo de tela/componente ultrapasse ~300–400 linhas, seguindo o padrão modular: `index.tsx` (JSX limpo) + `styles.ts` + `use-<nome>.ts` (apenas se houver estado/lógica) + pasta interna `components/` para subcomponentes/modais ricos.
3. Padronizar 100% das pastas e arquivos de `src/screens/` e `src/components/` para inglês em minúsculo com hífen (`kebab-case`, ex.: `workout-list/`, `workout-creator/`, `student-management/`, `physical-assessment/`), mantendo os nomes dos componentes React exportados em `PascalCase`.
4. Garantir responsividade real em qualquer tamanho de tela Android e iOS (telas compactas, telas grandes, notch/Dynamic Island e Android edge-to-edge).

REGRAS DE RESPONSIVIDADE (APLICAR EM CADA TELA EDITADA):
1. Substituir `SafeAreaView` importado de `"react-native"` por `SafeAreaView` de `"react-native-safe-area-context"` (com `edges={["top", "bottom"]}` ou `edges={["top"]}` quando houver TabBar inferior), evitando invasão da barra de status ou barra de gestos no Android/iOS.
2. Em cabeçalhos e linhas horizontais (`flexDirection: "row"`), garantir `flex: 1`, `minWidth: 0` nos containers de texto e `numberOfLines={1}` + `ellipsizeMode="tail"` em títulos/subtítulos/badges para nunca quebrar layout em telas estreitas.
3. Aplicar `maxFontSizeMultiplier={1.25}` em botões compactos, chips, badges e cabeçalhos para evitar estouro quando o usuário usa fonte grande no sistema.
4. Garantir `KeyboardAvoidingView` adequado em telas e modais com `TextInput`, e `ScrollView`/`FlatList` com `paddingBottom` seguro para não esconder botões finais.
5. Evitar larguras fixas rígidas em pixels que estourem telas de 360px (usar `width: "100%"`, `maxWidth`, `flex: 1` ou utilitários de `src/utils/responsive`).

REGRAS DE MIGRAÇÃO DE MODAIS:
- Migrar todos os `Alert.alert` e modais simples de confirmação/aviso/erro/sucesso para `<FeedbackModal />` (`danger`, `warning`, `success`, `info`).
- NÃO migrar modais ricos com formulários, inputs, listas, câmera, upload de arquivos ou resumos estatísticos (ex.: `AIGeneratorModal`, resumo de treino, histórico de fichas, importar modelo, formulários de avaliação).

REGRAS DE WINDOWS + GIT PARA RENOMEAÇÃO (`kebab-case`):
- Ao renomear pastas ou arquivos mudando apenas maiúsculas/minúsculas no Windows, usar SEMPRE 2 passos com `git mv` via nome temporário (ex.: `git mv Auth auth_tmp && git mv auth_tmp auth`) para não corromper o índice do Git.
- Atualizar todos os imports afetados em `src/routes/` e em todo o projeto.

TRAVAS RÍGIDAS (NÃO TOCAR / NÃO RENOMEAR):
- NÃO tocar em `src/components/Exercise/DraftExerciseCard` (ou após renomear pasta, manter seu código interno intacto).
- NÃO tocar em `src/domain/`.
- NÃO alterar a lógica interna do `FeedbackModal` (apenas movê-lo para `src/components/ui/feedback-modal/` no Lote 0).
- NÃO tocar em `supabase/functions/`.
- NÃO alterar strings `name="..."` nas rotas em `src/routes/` nem nomes usados em `navigation.navigate("...")`.
- NÃO alterar nomes de tabelas/colunas/RPCs do Supabase nem traduzir textos da interface em português.
- React Compiler: NUNCA reatribuir variável `let` externa dentro de `.map()` ou callbacks em `useMemo`.
- NUNCA passar `backgroundColor` em `<StatusBar>`.

ORDEM DOS LOTES SEQUENCIAIS (EXECUTAR APENAS O LOTE SOLICITADO POR VEZ):
- Lote 0: Mover `FeedbackModal` para `src/components/ui/feedback-modal/`, remover os 13 arquivos órfãos já confirmados e corrigir `useInsightDetail.ts.ts`.
- Lote 1: Módulo `auth` (FeedbackModal + quebra modular + responsividade + kebab-case).
- Lote 2: Módulo `onboarding` (FeedbackModal + quebra modular + responsividade + kebab-case).
- Lote 3: Módulo `user/training` e `user/dashboard` (FeedbackModal + quebra modular + responsividade + kebab-case).
- Lote 4: Restante de `user` (`profile`, `feed`, `finance`, `rating`, `anamnesis`).
- Lote 5: `personal/crm/student-management` (dividido em 2 sub-lotes se passar de 8 arquivos).
- Lote 6: `personal/crm/financial`, `personal/crm/new-contract` e `personal/crm/dashboard`.
- Lote 7: Restante de `personal`, `app/chat` e `src/components/`.

INÍCIO:
Execute SOMENTE o lote que eu pedir na minha mensagem. Não avance automaticamente para o próximo lote.