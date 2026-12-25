# AGENTS.md (MatchTrainer)
> Fonte única de verdade de regras de engenharia, Design System e workflow do repositório `C:\Users\user\MatchTrainer`.
> Lido nativamente por **Antigravity (`agy`)**, **Codex** e **Claude Code** (via `CLAUDE.md`) no VS Code e no Maestro.

---

## 0. Código sem comentários

**REGRA INEGOCIÁVEL: NUNCA escrever nenhum comentário no código (`//`, `/* */`, `/** */`, `--` em SQL ou `#` explicativo). Apenas código limpo, sem exceções.**

- Vale para todo arquivo do repositório: `.ts`, `.tsx`, `.js`, migrations e funções SQL do Supabase, scripts e configs.
- Também é proibido silenciar regra de lint com comentário (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`): corrigir a causa.
- A explicação do código vai na conversa, no commit ou nas notas do vault, nunca no arquivo.

---

## 1. Contexto do Projeto e Stack

- **Produto:** MatchTrainer, aplicativo mobile que conecta alunos e personal trainers por especialidade, com gestão de treinos, acompanhamento completo e recursos com IA (Gemini).
- **Fase atual:** Pré-lançamento (auditoria final de bugs, fechamento do chat com Gemini e estabilização do MVP).
- **Stack real do repositório:**
  - Expo SDK 58 (`app.json`), React Native 0.88, React 19, TypeScript
  - Navegação: React Navigation (`@react-navigation/native`, native-stack e bottom-tabs) em `src/routes/`
  - Estado: Zustand (`src/store/`)
  - Back-end e IA: Supabase (`src/services/supabase.ts` + Edge Functions em Deno em `supabase/functions/`) e Gemini
  - Estilização: `StyleSheet.create` + `src/utils/responsive.ts` (`scale`, `verticalScale`, `moderateScale`, base `375x812`)
- **Documentação estratégica e gestão (fora do repositório):** cofre do Obsidian em `C:\Users\user\OneDrive\Documentos\segundo cerebro\projetos\matchtrainer\`.

---

## 2. Design System Oficial (Cheat Sheet Inviolável)

> Spec completa e checklist de migração no cofre: `C:\Users\user\OneDrive\Documentos\segundo cerebro\projetos\matchtrainer\design-system.md`.
> Receitas de componentes sob demanda neste repositório: `.agents/skills/matchtrainer-ui/SKILL.md`.
> Fonte de tokens no código: `src/theme/theme.ts`.

- **Modo de cor:** 100% Dark Mode nativo (`userInterfaceStyle: "dark"`, `StatusBar barStyle="light-content"`, `keyboardAppearance="dark"`). Não existe Light Mode.
- **Paleta Dark Premium Azulado:**
  - Fundo de tela (`background`): `#040406` (puro/splash: `#000000`)
  - Card padrão (`surface`): `#0B0B11` | Card elevado (`surfaceElevated`): `#12121A` | Input / neutro (`surfaceInput`): `#14141D`
  - Bordas: `#1E1E2B` (`border`) e `#262635` (`borderLight`)
  - Textos (Escala Zinc): `#FFFFFF` (`text`), `#E4E4E7` (`textBody`), `#A1A1AA` (`textSecondary`), `#71717A` (`textMuted`)
- **Identidade da marca (Laranja Neon):** `#FF6B00` (`primary`), fundo translúcido `rgba(255, 107, 0, 0.14)` (`primaryBg`), borda `rgba(255, 107, 0, 0.50)` (`primaryBorder`).
- **Botão primário oficial (Neon Outlined):** fundo `rgba(255, 107, 0, 0.14)`, borda `1.5px #FF6B00`, texto `#FF6B00` em caixa alta (`DMSans_700Bold`). Botão sólido `#FF6B00` (texto `#000000`) fica reservado a CTAs compactos ou confirmações curtas.
- **Regra estrita do Vermelho (`#FF3B30`):** o vermelho **NÃO é cor da marca** e nunca deve se misturar com o laranja em elementos decorativos ou promocionais. Uso **exclusivo** para estados de erro, alertas críticos e ações destrutivas (como botão de sair, excluir ou cancelar contrato).
- **Demais semânticas:** sucesso/verificado `#00E676`, alerta/destaque `#FFD700`, info `#0A84FF`, WhatsApp `#25D366`.
- **Tons aposentados (proibido usar ou introduzir):** `#FF5100`, `#CC4100`, `#FF5500`, `rgba(255, 81, 0, ...)` e `#EF4444`.
- **Tipografia oficial:** `BebasNeue_400Regular` (títulos display/hero/seções) + `DM Sans` (`DMSans_400Regular`, `DMSans_500Medium`, `DMSans_600SemiBold`, `DMSans_700Bold`) para corpo e UI.
  - **Regra anti-bug Android:** nunca combine `fontFamily` customizada (`BebasNeue_*` ou `DMSans_*`) com `fontWeight: "bold" | "700" | "800" | "900"`. Escolha o peso sempre pelo token da fonte.
- **Motor e ícones obrigatórios:** usar exclusivamente `StyleSheet.create` + `src/utils/responsive.ts`. Usar apenas **`Ionicons`** (UI geral) e **`MaterialCommunityIcons`** (ícones específicos de fitness, CREF e IA). Nunca usar `className` do Tailwind (NativeWind não está instalado).

---

## 3. Fluxo Incremental de Código (Obrigatório)

Nunca pule etapas. Toda tarefa técnica neste repositório segue esta ordem fixa:

1. **Arquitetar e explicar primeiro:** ler os arquivos envolvidos, diagnosticar causa raiz ou requisitos, apresentar o plano em etapas pequenas (comparando alternativas com trade-offs quando houver decisão técnica) e aguardar o OK do Vinícius antes de editar.
2. **Implementar UMA parte por vez:** manter o diff cirúrgico e restrito ao escopo combinado da etapa atual.
3. **Testar e validar:** rodar checagens técnicas (`npx tsc --noEmit`, `npm run lint` nos arquivos alterados) e validar o comportamento no app antes de declarar a etapa pronta.
4. **Commit atômico:** somente após a validação com o Vinícius, fazer 1 commit limpo e descritivo dessa etapa antes de avançar para a próxima.

---

## 4. Estilo de Explicação e Comunicação

- **Na hora de arquitetar, debugar, codar e explicar decisões:** ser detalhado, ponto a ponto e etapa por etapa. Nunca jogar código pronto sem contexto.
- Explicar **como** e **por que** a solução funciona, comparar alternativas com trade-offs, apontar boas práticas e prevenir erros antes de implementar.
- **Na hora de apresentar checklist, status ou resumo operacional:** direto e objetivo.
- **Regra de escrita:** nunca usar o travessão ("—"). Usar vírgula, dois-pontos, parênteses ou ponto final.
- **Sempre fechar com ação:** encerrar toda resposta com o próximo passo prático em ordem lógica.

---

## 5. Proteção de Escopo (MVP) e Armadilhas do Repositório

- **Anti-perfeccionismo:** não refatorar telas ou fluxos fora do escopo pedido. Melhorias não essenciais para lançar o MVP devem ser sugeridas para o backlog (`backlog-pos-lancamento.md` no cofre), nunca implementadas de surpresa.
- **Git é responsabilidade exclusiva do Claude (regra permanente, 2026-12-21):** todas as operações de Git (`git add`, `git commit`, `git push` e revisão de `git diff`) são feitas somente pelo Claude. Outros agentes (como o Antigravity) não devem commitar: entregam as mudanças na árvore de trabalho e avisam o Vinícius.
- **Segurança e Git:** nunca commitar `.env`, chaves de API (Supabase/Gemini) ou arquivos temporários. Sempre revisar `git status` e `git diff` antes de commitar.
- **Armadilhas conhecidas deste repositório:**
  - `nativewind` **não está instalado** (apesar de existir `tailwind.config.js` legado): qualquer `className` em JSX do React Native é ignorado.
  - `supabase/functions/` roda em **Deno**, não em Node.js: respeitar imports Deno/ESM e não misturar dependências do app mobile lá dentro.
  - O projeto usa **Expo SDK 58** e React Native 0.88: conferir compatibilidade da API da versão atual antes de usar módulos nativos.
  - Em `App.tsx`, `maxFontSizeMultiplier = 1.2` está configurado globalmente para proteger o layout; respeitar isso ao dimensionar textos e containers.

---

## 6. Regras de Modularização e Limite de Linhas

- **Limite de linhas por arquivo:** nenhum arquivo novo ou refatorado deve ultrapassar **250 linhas** (teto máximo absoluto: 300 linhas).
- **Padrão de pasta obrigatório:** manter sempre a separação `index.tsx` (view), `styles.ts` (estilos) e `use-<nome>.ts` (lógica/estado).
- **Quando passar do limite:** extrair subcomponentes para uma subpasta `components/` (ex.: `components/autonomo-section.tsx`), tipos para `types.ts` ou funções puras para `helpers.ts` / `constants.ts` dentro da mesma pasta, mantendo tudo em **kebab-case**.
- **Segundo Cérebro obrigatório:** ao concluir qualquer rodada/entrega com commit, atualizar a nota de progresso em `C:\Users\user\OneDrive\Documentos\segundo cerebro\projetos\matchtrainer\`.

---

## 7. Skills Disponíveis neste Repositório

Carregar sob demanda conforme a tarefa:

| Skill | Caminho | Quando usar |
|---|---|---|
| `matchtrainer-dev` | `.agents/skills/matchtrainer-dev/SKILL.md` | Arquitetar, auditar bugs, implementar features ou refatorar código seguindo o fluxo incremental (`arquitetar -> codar -> testar -> commit`). Respeitar limite de 250 linhas e padrão de pasta (seção 6). |
| `matchtrainer-ui` | `.agents/skills/matchtrainer-ui/SKILL.md` | Criar ou ajustar telas, botões, cards, inputs, headers, modais ou migrar cores legadas seguindo o Design System oficial |
