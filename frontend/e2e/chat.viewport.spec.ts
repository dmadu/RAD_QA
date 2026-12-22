import { CHAT_VIEWPORTS, expectNoHorizontalScroll, expectNoOverlap } from './support/chatLayout';
import {
  DASHBOARD_PATH,
  FAST_TRACK_PATH,
  bubbleButton,
  bubbleWindow,
  expect,
  expectWebChatConnected,
  fastTrackPanel,
  startFastTrack,
  test,
} from './support/chatTest';

const HALF_TOLERANCE_PX = 16;

for (const vp of CHAT_VIEWPORTS) {
  const size = `${vp.width}x${vp.height}`;

  test.describe(`Chat layout at ${size} (S63)`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const path of [DASHBOARD_PATH, FAST_TRACK_PATH]) {
      test(`bubble collap