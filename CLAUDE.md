# CLAUDE.md (MatchTrainer)

@AGENTS.md

## Instruções para Claude Code
- A fonte única de verdade deste repositório é `AGENTS.md` (importado acima). Siga integralmente todas as regras de Design System, fluxo incremental (`arquitetar -> implementar 1 parte -> testar -> commit`), estilo de explicação detalhado passo a passo e proteção de escopo MVP.
- Nunca duplique regras aqui: qualquer alteração de padrão deve ser feita em `AGENTS.md`.
- **REGRA INEGOCIÁVEL: NUNCA escrever nenhum comentário no código (`//`, `/* */`, `/** */`, `--` em SQL ou `#` explicativo). Apenas código limpo, sem exceções.** (detalhes na seção 0 do `AGENTS.md`).
- **Git é responsabilidade exclusiva do Claude (regra permanente, 2026-12-21):** todas as operações de Git (`git add`, `git commit`, `git push` e revisão de `git diff`) são feitas somente pelo Claude. Outros agentes (como o Antigravity) não devem commitar: entregam as mudanças na árvore de trabalho e avisam o Vinícius.
- Skills disponíveis sob demanda em `.claude/skills/`:
  - `matchtrainer-dev`: fluxo incremental de desenvolvimento, auditoria e commit atômico.
  - `matchtrainer-ui`: receitas completas de componentes e tokens do Design System oficial.
