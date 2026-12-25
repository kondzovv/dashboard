// Script for the free Scriptable app (iOS): Home Screen and Lock Screen
// widgets in the Pulpit look (coin card, tasks, goal, habits). It signs in
// with the same account (credentials stay in the iPhone Keychain) and reads
// the user's Firestore document over REST — the app itself is never involved.
import { firebaseConfig } from './store';
import tpl from './scriptable.txt?raw';

export function scriptableScript() {
  return tpl.replace('__API_KEY__', firebaseConfig.apiKey).replace('__PROJECT__', firebaseConfig.projectId);
}
