import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DocumentReviewScreen } from './DocumentReviewScreen';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MockAiReview'>;

export function MockAiReviewScreen(props: Props) {
  return <DocumentReviewScreen {...props} mockVariant />;
}
