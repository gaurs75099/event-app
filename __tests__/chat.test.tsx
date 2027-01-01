import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChatComposer, composerPadding, keyboardOverlap } from '../src/components/EventConversation';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

test('composer blocks blank messages, trims text and resets after Send', async () => {
  const onSend = jest.fn();
  await render(<ChatComposer onSend={onSend} onFocus={jest.fn()} />);
  const input = screen.getByLabelText('Message');
  const send = screen.getByRole('button', { name: 'Send' });
  await fireEvent.changeText(input, '   ');
  await fireEvent.press(send);
  expect(onSend).not.toHaveBeenCalled();
  await fireEvent.changeText(input, '  See you there  ');
  await fireEvent.press(send);
  expect(onSend).toHaveBeenCalledWith('See you there');
  expect(input.props.value).toBe('');
  expect(send.props.accessibilityState.disabled).toBe(true);
});

test('keyboard submission uses the same send path', async () => {
  const onSend = jest.fn();
  await render(<ChatComposer onSend={onSend} onFocus={jest.fn()} />);
  const input = screen.getByLabelText('Message');
  await fireEvent.changeText(input, 'Hi');
  await fireEvent(input, 'submitEditing');
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(onSend).toHaveBeenCalledWith('Hi');
});

test.each([
  [80, 820, 570, 330],
  [80, 490, 570, 0],
  [80, 600, 570, 110],
  [80, 480, 570, 0],
])('composer compensates only for remaining keyboard overlap %i + %i at %i', (y, height, top, expected) => {
  expect(keyboardOverlap(y + height, top)).toBe(expected);
});

test('Android safe area and keyboard overlap are never counted twice', () => {
  expect(composerPadding(336, 336)).toBe(344);
  expect(composerPadding(24, 336)).toBe(344);
  expect(composerPadding(0, 0)).toBe(8);
});
