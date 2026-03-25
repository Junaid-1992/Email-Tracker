import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { COLORS } from '../constants';

// Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import EmailListScreen from '../screens/EmailList/EmailListScreen';
import EmailDetailScreen from '../screens/EmailDetail/EmailDetailScreen';
import AccountsScreen from '../screens/AccountSettings/AccountsScreen';
import AddAccountScreen from '../screens/AccountSettings/AddAccountScreen';
import StatsScreen from '../screens/Dashboard/StatsScreen';
import SendEmailScreen from '../screens/EmailDetail/SendEmailScreen';
import ManualEmailScreen from '../screens/EmailDetail/ManualEmailScreen';
import ProfileScreen from '../screens/Dashboard/ProfileScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  EmailDetail: { emailId: string };
  SendEmail: { replyTo?: any };
  ManualEmail: undefined;
  AddAccount: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type TabParamList = {
  Inbox: undefined;
  Accounts: undefined;
  Stats: undefined;
  Profile: undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.dark },
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          paddingBottom: 4,
          height: 60,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, string> = {
            Inbox: focused ? 'mail' : 'mail-outline',
            Accounts: focused ? 'server' : 'server-outline',
            Stats: focused ? 'bar-chart' : 'bar-chart-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return (
            <Ionicons
              name={icons[route.name] as any}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Inbox" component={EmailListScreen} options={{ tabBarLabel: 'Inbox' }} />
      <Tab.Screen name="Accounts" component={AccountsScreen} options={{ tabBarLabel: 'Accounts' }} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ tabBarLabel: 'Stats' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.dark }}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.dark },
        }}
      >
        {user ? (
          <>
            <RootStack.Screen name="Main" component={TabNavigator} />
            <RootStack.Screen
              name="EmailDetail"
              component={EmailDetailScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: COLORS.card },
                headerTintColor: COLORS.text,
                headerTitle: 'Email',
                headerBackTitle: 'Back',
                contentStyle: { backgroundColor: COLORS.dark },
              }}
            />
            <RootStack.Screen
              name="SendEmail"
              component={SendEmailScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: COLORS.card },
                headerTintColor: COLORS.text,
                headerTitle: 'Compose',
                presentation: 'modal',
              }}
            />
            <RootStack.Screen
              name="ManualEmail"
              component={ManualEmailScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: COLORS.card },
                headerTintColor: COLORS.text,
                headerTitle: 'Add Email',
                presentation: 'modal',
              }}
            />
            <RootStack.Screen
              name="AddAccount"
              component={AddAccountScreen}
              options={{
                headerShown: true,
                headerStyle: { backgroundColor: COLORS.card },
                headerTintColor: COLORS.text,
                headerTitle: 'Add Account',
                presentation: 'modal',
              }}
            />
          </>
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
