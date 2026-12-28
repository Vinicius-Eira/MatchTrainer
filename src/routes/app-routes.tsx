import React, { useCallback, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { ActiveWorkoutMiniPlayer } from "../components/training/active-workout-mini-player";
import { FloatingTabBar } from "../components/ui/floating-tab-bar";
import { useSessaoAtiva } from "../services/treino/sessao-ativa";
import { StackActions } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { Chat } from "../screens/app/chat";
import { Messages } from "../screens/app/messages";
import { ChoiceScreen } from "../screens/auth/choice-screen";
import { EsqueciSenha } from "../screens/auth/password/forgot-password";
import { RedefinirSenha } from "../screens/auth/password/reset-password";
import { PersonalCadastro } from "../screens/auth/personal/personal-register";
import { PersonalLogin } from "../screens/auth/personal/personal-login";
import { SplashScreen } from "../screens/auth/splash-screen";
import { TermosDeUso } from "../screens/auth/terms-of-use";
import { AlunoCadastro } from "../screens/auth/user/student-register";
import { AlunoLogin } from "../screens/auth/user/student-login";
import { AtivarConvite } from "../screens/auth/user/activate";
import { MiniOnboarding } from "../screens/onboarding/aluno-onboarding";
import { AlunoModoEscolha } from "../screens/onboarding/aluno-modo-escolha";
import { AlunoSetup } from "../screens/onboarding/aluno-setup";
import { PersonalSetup } from "../screens/onboarding/personal-setup";
import { InsightDetailScreen } from "../screens/personal/crm/dashboard/insight-detail";
import { PersonalDashboard } from "../screens/personal/crm/dashboard";
import { PainelCrescimento } from "../screens/personal/crm/financeiro/painel-crescimento";
import { Recebimentos } from "../screens/personal/crm/financeiro/recebimentos";
import { AnamneseBuilder } from "../screens/personal/crm/gestao-alunos/anamnese";
import { HistoricoTreinosAluno } from "../screens/personal/crm/gestao-alunos/historico-treinos-aluno";
import { ListaTreinosAluno } from "../screens/personal/crm/gestao-alunos/lista-treinos-aluno";
import { MeusAlunos } from "../screens/personal/crm/gestao-alunos/meus-alunos";
import { VisaoAluno } from "../screens/personal/crm/gestao-alunos/visao-aluno";
import { Bioimpedancia } from "../screens/personal/crm/gestao-alunos/formulario-bioimpedancia";
import { Adipometria } from "../screens/personal/crm/gestao-alunos/adipometria";
import { ImportarAvaliacaoCsv } from "../screens/personal/crm/gestao-alunos/importar-avaliacao-csv";
import { AdicionarAluno } from "../screens/personal/crm/novo-contrato/adicionar-aluno";
import { ContratoMatch } from "../screens/personal/crm/novo-contrato/contrato-match";
import { PropostaAluno } from "../screens/personal/crm/novo-contrato/proposta-aluno";
import { ExerciseLibraryScreen } from "../screens/personal/exercise-library";
import { Avaliacoes } from "../screens/personal/feedback";
import { FeedbackPersonal } from "../screens/personal/feedback/personal";
import { NotificacoesPersonal } from "../screens/personal/notificacoes";
import { Presets } from "../screens/personal/presets/presets";
import { WorkoutCreator } from "../screens/personal/workout-creator";
import { Anamnese } from "../screens/user/anamnese";
import { QuestionnaireForm } from "../screens/user/anamnese/questionnaire-form";
import { AlunoDashboard } from "../screens/user/dashboard";
import { FeedPersonal } from "../screens/user/feed";
import { PersonalPublicProfile } from "../screens/user/feed/personal-public-profile";
import { Finance } from "../screens/user/finance";
import { PerfilAluno } from "../screens/user/perfil";
import { EditarPerfilAluno } from "../screens/user/perfil/editar";
import { RaioXTreino } from "../screens/user/perfil/raio-x-treino";
import { Avaliar } from "../screens/user/rating/avaliar";
import { AvaliarPersonal } from "../screens/user/rating/avaliar-personal";
import { Progress } from "../screens/user/training/progress";
import { RotinasScreen } from "../screens/user/rotinas";
import { RotinaEditor } from "../screens/user/rotinas/rotina-editor";
import { CompartilharTreino } from "../screens/user/training/compartilhar-treino";
import { WorkoutCompletion } from "../screens/user/training/workout-completion";
import { WorkoutList } from "../screens/user/training/workout-list";
import { WorkoutPreview } from "../screens/user/training/workout-preview";
import { WorkoutSession } from "../screens/user/training/workout-session";
import { QuickWorkoutLog } from "../screens/user/training/quick-workout-log";
import { PlanosScreen } from "../screens/billing/planos";
import { PersonalPerfil } from "../screens/personal/perfil";

const Stack = createNativeStackNavigator();
const FeedStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AutonomoTab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

function PersonalStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={PersonalLogin} />
      <Stack.Screen name="Cadastro" component={PersonalCadastro} />
      <Stack.Screen name="PersonalSetup" component={PersonalSetup} />
      <Stack.Screen name="PersonalDashboard" component={PersonalDashboard} />
      <Stack.Screen name="Avaliacoes" component={Avaliacoes} />
    </Stack.Navigator>
  );
}

function FeedStackNavigator() {
  return (
    <FeedStack.Navigator screenOptions={{ headerShown: false }}>
      <FeedStack.Screen name="FeedPersonalHome" component={FeedPersonal} />
    </FeedStack.Navigator>
  );
}

function UsuarioTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FF6B00",
        tabBarInactiveTintColor: "#8E8E9A",
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <Tab.Screen
        name="Início"
        component={FeedStackNavigator}
        options={{
          headerShown: false,
          tabBarLabel: "Início",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Meu Perfil"
        component={PerfilAluno}
        initialParams={{ emAba: true }}
        options={{
          headerShown: false,
          tabBarLabel: "Perfil",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "person" : "person-outline"} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function comNavegacaoRaiz(Tela: React.ComponentType<any>) {
  function TelaEmAba({ navigation, route }: any) {
    const nav = useMemo(() => {
      const raiz = navigation.getParent();
      if (!raiz) return navigation;
      return {
        ...navigation,
        reset: (estado: any) => raiz.reset(estado),
        replace: (name: string, params?: object) => raiz.dispatch(StackActions.replace(name, params)),
        goBack: () => {
          if (navigation.canGoBack()) navigation.goBack();
        },
      };
    }, [navigation]);
    return <Tela navigation={nav} route={route} />;
  }
  TelaEmAba.displayName = `EmAba(${Tela.displayName || Tela.name || "Tela"})`;
  return TelaEmAba;
}

const AutonomoInicioTela = comNavegacaoRaiz(AlunoDashboard);
const AutonomoTreinosTela = comNavegacaoRaiz(RotinasScreen);
const AutonomoEvolucaoTela = comNavegacaoRaiz(Progress);
const AutonomoPerfilTela = comNavegacaoRaiz(PerfilAluno);

function TabBarAutonomo(props: BottomTabBarProps) {
  const temSessao = useSessaoAtiva((s) => Boolean(s.rascunho));
  const { navigation } = props;
  const abrirSessao = useCallback(() => {
    const rascunho = useSessaoAtiva.getState().rascunho;
    if (!rascunho) return;
    navigation.navigate("WorkoutSession", {
      treinoId: rascunho.treinoId,
      conexaoId: rascunho.conexaoId,
      retomar: true,
    });
  }, [navigation]);
  const acessorio = useMemo(
    () => (temSessao ? <ActiveWorkoutMiniPlayer onAbrir={abrirSessao} /> : null),
    [abrirSessao, temSessao]
  );
  return <FloatingTabBar {...props} accessory={acessorio} />;
}

function AlunoAutonomoTabs() {
  return (
    <AutonomoTab.Navigator
      initialRouteName="AutonomoInicio"
      backBehavior="firstRoute"
      tabBar={(props) => <TabBarAutonomo {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FF6B00",
        tabBarInactiveTintColor: "#8E8E9A",
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <AutonomoTab.Screen
        name="AutonomoInicio"
        component={AutonomoInicioTela}
        initialParams={{ modoAutonomo: true, emAba: true }}
        options={{
          tabBarLabel: "Hoje",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "flame" : "flame-outline"} size={size} color={color} />
          ),
        }}
      />
      <AutonomoTab.Screen
        name="AutonomoTreinos"
        component={AutonomoTreinosTela}
        initialParams={{ modoAutonomo: true, emAba: true }}
        options={{
          tabBarLabel: "Rotinas",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "barbell" : "barbell-outline"} size={size} color={color} />
          ),
        }}
      />
      <AutonomoTab.Screen
        name="AutonomoEvolucao"
        component={AutonomoEvolucaoTela}
        initialParams={{ modoAutonomo: true, emAba: true }}
        options={{
          tabBarLabel: "Evolução",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "trending-up" : "trending-up-outline"} size={size} color={color} />
          ),
        }}
      />
      <AutonomoTab.Screen
        name="AutonomoPerfil"
        component={AutonomoPerfilTela}
        initialParams={{ emAba: true }}
        options={{
          tabBarLabel: "Perfil",
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? "person" : "person-outline"} size={size} color={color} />
          ),
        }}
      />
    </AutonomoTab.Navigator>
  );
}

function AlunoDashboardRoute(props: any) {
  if (props.route?.params?.modoAutonomo === true) return <AlunoAutonomoTabs />;
  return <AlunoDashboard {...props} />;
}

export function AppRoutes() {
  return (
    <RootStack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="Splash" component={SplashScreen} />
      <RootStack.Screen name="ChoiceScreen" component={ChoiceScreen} />
      <RootStack.Screen name="TermosDeUso" component={TermosDeUso} />
      <RootStack.Screen name="EsqueciSenha" component={EsqueciSenha} />
      <RootStack.Screen name="RedefinirSenha" component={RedefinirSenha} />
      <RootStack.Screen name="AtivarConvite" component={AtivarConvite} />
      
      <RootStack.Screen name="MiniOnboarding" component={MiniOnboarding} options={{ gestureEnabled: false }} />
      <RootStack.Screen name="AdicionarAluno" component={AdicionarAluno} />
      <RootStack.Screen name="ContratoMatch" component={ContratoMatch} />
      <RootStack.Screen name="VisaoAluno" component={VisaoAluno} />
      <RootStack.Screen name="Chat" component={Chat} />
      <RootStack.Screen name="Messages" component={Messages} />
      
      <RootStack.Screen name="PersonalLogin" component={PersonalLogin} />
      <RootStack.Screen name="PersonalCadastro" component={PersonalCadastro} />
      <RootStack.Screen name="PersonalSetup" component={PersonalSetup} />
      <RootStack.Screen name="MeusAlunos" component={MeusAlunos} />
      <RootStack.Screen name="AnamneseBuilder" component={AnamneseBuilder} />
      <RootStack.Screen name="ListaTreinosAluno" component={ListaTreinosAluno} />
      <RootStack.Screen name="HistoricoTreinosAluno" component={HistoricoTreinosAluno} />
      <RootStack.Screen name="PersonalDashboard" component={PersonalDashboard} />
      <RootStack.Screen name="NotificacoesPersonal" component={NotificacoesPersonal} />
      <RootStack.Screen name="InsightDetailScreen" component={InsightDetailScreen} />
      <RootStack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
      <RootStack.Screen name="Presets" component={Presets} />
      <RootStack.Screen name="WorkoutCreator" component={WorkoutCreator} />
      <RootStack.Screen name="RotinaEditor" component={RotinaEditor} />
      <RootStack.Screen name="CompartilharTreino" component={CompartilharTreino} />
      <RootStack.Screen name="FeedbackPersonal" component={FeedbackPersonal} />
      <RootStack.Screen name="Avaliacoes" component={Avaliacoes} />

      <RootStack.Screen name="Bioimpedancia" component={Bioimpedancia} options={{ presentation: 'modal' }} />
      <RootStack.Screen name= "Adipometria" component={Adipometria} options={{ presentation: "modal" }} />
      <RootStack.Screen name="ImportarAvaliacaoCsv" component={ImportarAvaliacaoCsv} options={{ presentation: "modal" }} />
      <RootStack.Screen name="AlunoLogin" component={AlunoLogin} />
      <RootStack.Screen name="AlunoCadastro" component={AlunoCadastro} />
      <RootStack.Screen name="AlunoModoEscolha" component={AlunoModoEscolha} options={{ gestureEnabled: false }} />
      <RootStack.Screen name="AlunoSetup" component={AlunoSetup} />
      <RootStack.Screen name="AlunoDashboard" component={AlunoDashboardRoute} />
      <RootStack.Screen name="PersonalPublicProfile" component={PersonalPublicProfile} />
      <RootStack.Screen name="RaioXTreino" component={RaioXTreino} />
      <RootStack.Screen name="PerfilAluno" component={PerfilAluno} />
      <RootStack.Screen name="EditarPerfilAluno" component={EditarPerfilAluno} />
      <RootStack.Screen name="AvaliarPersonal" component={AvaliarPersonal} />
      <RootStack.Screen name="Avaliar" component={Avaliar} options={{ presentation: "modal" }} />
      <RootStack.Screen name="UsuarioTabs" component={UsuarioTabNavigator} />
      <RootStack.Screen name="PersonalStack" component={PersonalStackNavigator} />
      <RootStack.Screen name="Recebimentos" component={Recebimentos} />
      <RootStack.Screen name="PainelCrescimento" component={PainelCrescimento} />
      <RootStack.Screen name="PropostaAluno" component={PropostaAluno} />
      <RootStack.Screen name="WorkoutList" component={WorkoutList} />
      <RootStack.Screen name="WorkoutSession" component={WorkoutSession} />
      <RootStack.Screen name="WorkoutPreview" component={WorkoutPreview} />
      <RootStack.Screen name="WorkoutCompletion" component={WorkoutCompletion} />
      <RootStack.Screen name="QuickWorkoutLog" component={QuickWorkoutLog} options={{ presentation: "modal" }} />
      <RootStack.Screen name="Progress" component={Progress} />
      <RootStack.Screen name="Finance" component={Finance} />
      <RootStack.Screen name="Anamnese" component={Anamnese} />
      <RootStack.Screen name="QuestionnaireForm" component={QuestionnaireForm} />
      <RootStack.Screen name="PersonalPerfil" component={PersonalPerfil} />
      <RootStack.Screen name="PlanosScreen" component={PlanosScreen} />
    </RootStack.Navigator>
  );
}