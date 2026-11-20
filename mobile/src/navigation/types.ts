import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  ToDo: undefined;
  Payments: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  DocumentPreparation: undefined;
  DocumentReview: undefined;
  MockAiReview: undefined;
  MockAiResult: undefined;
  ProposedTaskCombo: undefined;
  CandidateReview: undefined;
  UsagePolicy: undefined;
};
