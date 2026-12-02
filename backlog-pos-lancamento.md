# Backlog: Pre-lançamento vs Pos-lançamento

## Pre-lançamento obrigatorio (bloqueiam aprovação nas lojas)

- [ ] Validar que a URL https://matchtrainer.com.br/privacidade esta no ar (sem erro 404) e retorna a pagina de Politica de Privacidade corretamente.
- [ ] Executar e testar a RPC `delete_user_account` no Supabase: confirmar que apaga corretamente os dados do usuario (treinos, avaliações, perfil, conexões) e que o `auth.signOut()` subsequente funciona sem erro.
- [ ] Testar o fluxo completo de exclusão de conta no app (Aluno e Personal): clicar no botão, confirmar no FeedbackModal, verificar loading, sucesso (redirect para ChoiceScreen) e cenário de erro.

## Pos-lançamento (melhorias e integrações futuras)

- [ ] **Push Notifications:** integrar `expo-notifications` para notificar alunos sobre novos treinos, mensagens do personal e lembretes de sessão.
- [ ] **Deep Linking:** configurar linking map no React Navigation para suportar links universais (convites, redirecionamentos de e-mail, compartilhamento de perfil).
- [ ] **Monitoramento de erros:** integrar `@sentry/react-native` para captura automatica de crashes, erros de JS e breadcrumbs de navegação em produção.
