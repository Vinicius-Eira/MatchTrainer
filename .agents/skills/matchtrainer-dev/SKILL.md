---
name: matchtrainer-dev
description: >-
  Fluxo oficial de engenharia, auditoria de bugs e entrega incremental do MatchTrainer.
  Ative sempre que for planejar arquitetura, corrigir bugs, integrar Gemini/Supabase,
  refatorar código ou preparar commits em C:\Users\user\MatchTrainer.
---

# MatchTrainer Dev · Fluxo Incremental e Auditoria

## 1. Quando usar esta skill
Use este procedimento em qualquer tarefa de código no MatchTrainer (bugfix, auditoria, integração de IA/Supabase, refactor ou nova funcionalidade do MVP).

## 2. Regra de ouro (4 etapas obrigatórias)
Nunca pule direto para alterações grandes nem misture várias etapas no mesmo commit:

### Etapa 1 · Diagnóstico e Arquitetura (antes de editar)
1. Leia os arquivos diretamente envolvidos (tela, hook, serviço, store, Edge Function ou schema).
2. Explique para o Vinícius, ponto a ponto:
   - O que existe hoje e qual é a causa raiz (ou requisito exato).
   - Quais alternativas existem e os trade-offs de cada uma (complexidade, risco de regressão, performance, impacto no MVP).
   - Quais arquivos serão alterados nesta fatia e o que **não** entra nesta fatia (anti-perfeccionismo).
3. Aguarde a aprovação do plano antes de editar código (exceto quando o Vinícius já autorizou explicitamente a execução direta).

### Etapa 2 · Implementação Cirúrgica (1 parte por vez)
1. Implemente apenas a fatia aprovada, com o menor diff limpo possível. Respeite o limite de **250 linhas por arquivo** (teto absoluto: 300) e o padrão de pasta `index.tsx` / `styles.ts` / `use-<nome>.ts` (ver AGENTS.md, seção 6).
2. Se envolver UI/estilos, carregue também a skill `matchtrainer-ui` e respeite integralmente `src/theme/theme.ts` e o Design System oficial.
3. Se envolver `supabase/functions/`, lembre que o runtime é **Deno** (imports compatíveis com Deno/ESM, variáveis via `Deno.env.get`, nunca expor segredos no client mobile).
4. Se encontrar bug paralelo ou ideia boa fora do escopo da etapa atual, **não misture no diff**: reporte ao Vinícius para entrar no próximo passo ou no backlog pós-lançamento.

### Etapa 3 · Testes e Validação
Antes de sugerir commit, execute e reporte os resultados reais:
1. Checagem de tipos TypeScript:
   ```bash
   npx tsc --noEmit
   ```
2. Lint focado nos arquivos alterados (ou `npm run lint` quando aplicável):
   ```bash
   npx eslint <arquivos-alterados>
   ```
3. Revisão de segurança e diff:
   ```bash
   git status
   git diff --stat
   ```
   Confirmar que `.env`, chaves de API e arquivos temporários não estão sendo incluídos.
4. Descreva exatamente o que o Vinícius deve testar no Expo/aparelho para validar o comportamento na prática.

### Etapa 4 · Commit Atômico
Somente após a validação do Vinícius:
1. Faça `git add` apenas dos arquivos daquela etapa (nunca `git add .` cego).
2. Use mensagem clara no padrão Conventional Commits em português:
   - `fix(chat): corrigir envio de contexto para o Gemini`
   - `refactor(theme): atualizar tokens oficiais do Design System`
   - `feat(treino): validar conclusão de sessão`
   - `chore(rules): estruturar AGENTS.md, CLAUDE.md e skills multi-IA`
3. Confirme `git status` limpo antes de propor a próxima etapa.
4. Se a etapa conclui uma rodada/entrega, atualize a nota de progresso no Segundo Cérebro (`C:\Users\user\OneDrive\Documentos\segundo cerebro\projetos\matchtrainer\`).

## 3. Estilo de resposta obrigatório
- Explicação detalhada, ponto a ponto e etapa por etapa (nada jogado sem contexto).
- Nunca usar o travessão ("—").
- Encerrar sempre com o próximo passo prático em ordem lógica.
