---
name: matchtrainer-ui
description: >-
  Guia prático do Design System oficial do MatchTrainer (tokens, tipografia,
  botões Neon Outlined, cards, inputs, headers, modais e migração de cores legadas).
  Ative sempre que criar ou editar telas, estilos ou componentes visuais em src/.
---

# MatchTrainer UI · Design System Oficial (Receitas de Código)

> Spec estratégica e checklist completo de migração no cofre:
> `C:\Users\user\OneDrive\Documentos\segundo cerebro\projetos\matchtrainer\design-system.md`

## 1. Regras Invioláveis de UI
1. **100% Dark Mode Premium Azulado** (`#040406` fundo, `#0B0B11` card, `#12121A` elevado, `#14141D` input/neutro, `#1E1E2B` borda).
2. **Laranja Neon (`#FF6B00`)** é a cor oficial da marca.
3. **Vermelho (`#FF3B30`) NÃO é cor da marca:** usar **exclusivamente** para erro, alerta crítico e ação destrutiva (ex: sair da conta, excluir, cancelar crítico). Nunca misturar com laranja em decoração.
4. **Motor obrigatório:** `StyleSheet.create` + `src/utils/responsive.ts` (`scale`, `verticalScale`, `moderateScale`). Proibido usar `className` (NativeWind não está instalado).
5. **Ícones permitidos:** apenas **`Ionicons`** (UI geral) e **`MaterialCommunityIcons`** (ícones fitness, CREF e IA). Não importar `Feather`, `FontAwesome5` ou `Octicons`.
6. **Zero hardcode novo:** importar cores, fontes, espaçamentos e raios de `src/theme/theme.ts`.

## 2. Cores Proibidas (Legado a Substituir)
Sempre que tocar em um arquivo que contenha estas cores antigas, migre para o token oficial:
- `#FF5100`, `#CC4100`, `#FF5500` -> `theme.colors.primary` (`#FF6B00`)
- `rgba(255, 81, 0, ...)` -> `theme.colors.primaryBg` (`rgba(255, 107, 0, 0.14)`) ou `primaryBorder` (`rgba(255, 107, 0, 0.50)`)
- `#EF4444` -> `theme.colors.danger` (`#FF3B30`) somente se for erro/crítico/destrutivo

## 3. Tipografia (`Bebas Neue` + `DM Sans`)
- **Regra anti-bug Android:** nunca aplicar `fontWeight: "bold" | "600" | "700" | "800" | "900"` junto com `fontFamily` customizada (`BebasNeue_*` ou `DMSans_*`). No Android isso força fallback para Roboto. Escolha o peso pelo token:
  - `theme.fonts.title` (`BebasNeue_400Regular`): `hero` (36/42), `h1` (26/30), `h2` (20/24)
  - `theme.fonts.bodyBold` (`DMSans_700Bold`): `h3` (16/22), botões, valores de KPI, `micro` (10/14 uppercase `letterSpacing: 0.8`)
  - `theme.fonts.bodySemiBold` (`DMSans_600SemiBold`): `caption` (12/16), labels, tabs, badges
  - `theme.fonts.bodyMedium` (`DMSans_500Medium`): `bodySmall` (13/19), subtítulos de card
  - `theme.fonts.body` (`DMSans_400Regular`): `body` (14/20), parágrafos, inputs
- Use `moderateScale(n)` com inteiros da escala (`36, 26, 20, 16, 14, 13, 12, 10`); evite meios pontos (`10.5`, `11.5`, `12.5`).

## 4. Receitas dos Componentes Principais

### 4.1 Botões (Hierarquia Oficial)
- **Primário (Neon Outlined, assinatura da marca):**
  - `height: verticalScale(52)` (`56` em Auth), `borderRadius: moderateScale(16)`
  - `backgroundColor: "rgba(255, 107, 0, 0.14)"` (com `LinearGradient` sutil opcional), `borderWidth: 1.5`, `borderColor: "#FF6B00"`
  - Texto: `color: "#FF6B00"`, `fontFamily: theme.fonts.bodyBold`, `fontSize: moderateScale(14)`, `textTransform: "uppercase"`, `letterSpacing: 0.8`
  - Glow: `shadowColor: "#FF6B00"`, `shadowOpacity: 0.22`, `shadowRadius: 12`, `elevation: 4`
- **Destaque Sólido (somente CTAs compactos / confirmação curta):**
  - `backgroundColor: "#FF6B00"`, `borderRadius: moderateScale(12)`, texto `#000000` (`DMSans_700Bold`, uppercase).
- **Secundário Neutro (cancelar / voltar / auxiliar):**
  - `height: verticalScale(48)`, `borderRadius: moderateScale(14)`, `backgroundColor: "#14141D"`, `borderWidth: 1`, `borderColor: "#262635"`, texto `#E4E4E7` (`DMSans_600SemiBold`).
- **Destrutivo (exclusivo sair / excluir / ação crítica):**
  - `height: verticalScale(48)`, `borderRadius: moderateScale(14)`, `backgroundColor: "rgba(255, 59, 48, 0.12)"`, `borderWidth: 1.5`, `borderColor: "#FF3B30"`, texto `#FF3B30` (`DMSans_700Bold`, uppercase).
- **Disabled:** `opacity: 0.55`.

### 4.2 Cards
- **Padrão:** `backgroundColor: "#0B0B11"`, `borderRadius: moderateScale(20)`, `padding: scale(16)`, `borderWidth: 1`, `borderColor: "#1E1E2B"`.
- **Destaque / Ativo:** `borderColor: "rgba(255, 107, 0, 0.25)"` (ou `0.45` selecionado) + glow primário sutil.
- **Indicador Semântico:** adiciona `borderLeftWidth: 3.5` na cor do status (`primary`, `success`, `warning` ou `danger` exclusivamente para erro/alerta crítico).

### 4.3 Inputs
- **Formulário:** `height: verticalScale(56)`, `borderRadius: moderateScale(16)`, `paddingHorizontal: scale(16)`, `backgroundColor: "#0B0B11"`, `borderWidth: 1`, `borderColor: "#1E1E2B"`, `cursorColor: "#FF6B00"`, `keyboardAppearance="dark"`, placeholder `#71717A`.
- **Foco:** `borderColor: "#FF6B00"`, `backgroundColor: "rgba(255, 107, 0, 0.06)"`.
- **Erro:** `borderColor: "#FF3B30"` + mensagem `#FF3B30` (`moderateScale(12)`).
- **Busca:** `height: verticalScale(48)`, `borderRadius: moderateScale(14)`.

### 4.4 Headers e Modais
- **Headers:** preferir `useSafeAreaInsets().top + verticalScale(12)` em vez de números fixos por `Platform.OS`. Botão voltar padrão `40x40`, `borderRadius: moderateScale(12)`, `backgroundColor: "rgba(255,255,255,0.05)"`, `borderColor: "rgba(255,255,255,0.08)"`.
- **Bottom Sheet:** `animationType="slide"`, `transparent`, backdrop `rgba(0,0,0,0.78)` ou `BlurView tint="dark"`, container `#0B0B11`, `borderTopLeftRadius` e `borderTopRightRadius: moderateScale(28)`, handle `40x4` `#262635`.
- **Diálogo Central:** `animationType="fade"`, `transparent`, backdrop `rgba(0,0,0,0.88)`, card `#0B0B11`, `borderRadius: moderateScale(26)`, `padding: scale(24)`, borda `primaryBorder` (ou `dangerBorder` se ação destrutiva).
