import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  ToDo: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  DocumentPreparation: undefined;
  DocumentReview: undefined;
  MockAiProcessing: undefined;
  MockAiResult: undefined;
  CandidateReview: undefined;
};
