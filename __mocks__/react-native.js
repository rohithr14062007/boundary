module.exports = {
  Platform: {
    OS: 'node',
    select: (obj) => obj.default || obj.ios || obj.android,
  },
  Share: {
    share: jest.fn().mockResolvedValue({ action: 'sharedAction' }),
  },
  Alert: {
    alert: jest.fn(),
  },
  StyleSheet: {
    create: (styles) => styles,
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  TextInput: 'TextInput',
  Modal: 'Modal',
  Switch: 'Switch',
  SafeAreaView: 'SafeAreaView',
  StatusBar: 'StatusBar',
};
