'use strict';

// 주인공과 도착지에서 기다리는 인물의 이름, 그림, 방향 및 크기
const jihoon = {
  name: '지훈', english: 'Jihoon', subject: '지훈이', target: '신랑 지훈을', join: '과',
  prefix: 'groom-', wait: 'groom', greet: 'open', greetLeft: false, greetHeight: 69,
  proposal: 'proposal', fallHeight: 59, flipHug: false, color: '#645248'
};
const yuri = {
  name: '유리', english: 'Yuri', subject: '유리가', target: '신부 유리를', join: '와',
  prefix: '', wait: 'bride-wait', greet: 'bride', greetLeft: true, greetHeight: 70,
  fallHeight: 76, flipHug: true, color: '#b85451'
};
const [runner, waiting] = new URLSearchParams(location.search).get('player') === 'jihoon'
  ? [jihoon, yuri] : [yuri, jihoon];
const coupleNames = runner.english + ' & ' + waiting.english;
const coupleKo = runner.name + runner.join + ' ' + waiting.name;

const el = id => document.getElementById(id);
const board = el('board'), ending = el('ending');
el('couple').textContent = coupleNames;
document.title = '결혼합니다 · ' + coupleKo;
board.setAttribute('aria-label', `${runner.name}에서 ${waiting.name}까지 손으로 길을 그려 주세요`);
ending.setAttribute('aria-label', ending.getAttribute('aria-label').replace('유리와 지훈', coupleKo));

// speed는 초당 이동 거리, delay는 성공 후 대기 시간(초)입니다.
// mirror는 배경과 도착 방향, faceLeft는 출발할 때의 방향입니다.
// 각 단계의 위치는 가로 408, 세로 532인 게임판의 왼쪽 위를 기준으로 합니다.
// start와 goal은 [가로 위치, 세로 위치]입니다.
// props는 [종류, 가로 위치, 세로 위치, 너비], items는 [종류, 가로 위치, 세로 위치]입니다.
// 좌우 왕복 토끼는 [높이, 왕복 시간(초), 방향, 왼쪽 한계, 오른쪽 한계]입니다.
// 타원 토끼의 around는 props의 덤불 번호(0부터 시작), rx와 ry는 반지름, period는 한 바퀴의 시간(초)입니다.

const LEVELS = [
  // 1단계 · 꽃길 미로
  {
    label: "꽃길 미로",
    success: "두 사람이 만났어요!",
    speed: 224, delay: 1.55, showNames: true,
    help: `${runner.name}부터 ${waiting.name}까지 길을 그려 주세요`,
    start: [57, 467], goal: [344, 91],
    props: [
      ["bush", 27, 397, 84], ["bush", 88, 399, 78], ["rose", 147, 399, 76],
      ["bush", 205, 393, 83], ["tulip", 389, 390, 70], ["rose", 168, 269, 86],
      ["bush", 235, 272, 82], ["bush", 301, 271, 81], ["bush", 371, 268, 93],
      ["rose", 63, 145, 83], ["bush", 126, 136, 77], ["tulip", 305, 168, 70], ["tulip", 23, 189, 60]
    ],
    rabbits: [],
    items: [],
  },
  // 2단계 · 여섯 개의 마음
  {
    label: "여섯 개의 마음",
    success: "하트 6개를 모두 모았어요!",
    speed: 224, delay: 1.55, mirror: true, faceLeft: true,
    help: "하트 6개를 모두 모아 주세요",
    start: [342, 454],
    goal: [60, 93],
    props: [
      ["rose", 133, 463, 73], ["bush", 38, 465, 56], ["pond", 277, 377, 115],
      ["tulip", 372, 339, 64], ["bush", 125, 312, 73], ["rose", 48, 205, 85],
      ["bush", 119, 202, 81], ["bush", 246, 243, 76], ["rose", 236, 98, 84],
      ["tulip", 351, 115, 79], ["bush", 399, 176, 48]
    ],
    rabbits: [],
    items: [
      ["heart", 254, 463], ["heart", 83, 401], ["heart", 110, 255],
      ["heart", 226, 300], ["heart", 347, 231], ["heart", 227, 185]
    ],
  },
  // 3단계 · 토끼 세 마리
  {
    label: "토끼 세 마리",
    success: "토끼 세 마리를 피했어요!",
    speed: 188, delay: 1.55,
    help: `토끼 세 마리를 피해 ${waiting.name}에게 가세요`,
    start: [59, 467], goal: [344, 88],
    props: [
      ["tulip", 33, 410, 58], ["rose", 222, 439, 84], ["bush", 290, 441, 78],
      ["tulip", 354, 438, 72], ["bush", 32, 307, 68], ["bush", 89, 307, 69],
      ["rose", 353, 308, 74], ["rose", 64, 195, 78], ["bush", 282, 192, 81],
      ["bush", 351, 192, 78], ["bush", 112, 81, 65]
    ],
    rabbits: [ [376, 3.85, 1], [258, 3.2, -1], [137, 3.65, 1] ],
    items: [],
  },
  // 4단계 · 프러포즈
  {
    label: "프러포즈",
    success: "우리, 결혼할까요?",
    speed: 235, delay: 2.2, proposal: true, faceLeft: true,
    help: "부케를 먼저 챙기고 반지를 찾아 주세요",
    start: [332, 458],
    goal: [343, 93],
    props: [
      ["rose", 36, 480, 73], ["bush", 149, 389, 77], ["bush", 205, 398, 74],
      ["tulip", 354, 368, 75], ["tulip", 28, 277, 54], ["bush", 162, 252, 58],
      ["rose", 218, 266, 69], ["bush", 279, 248, 67], ["rose", 177, 111, 69],
      ["rose", 236, 109, 62]
    ],
    rabbits: [ [324, 3.76, -1, 17, 391], [174, 3.55, 1, 17, 391] ],
    items: [ ["bouquet", 57, 402], ["ring", 350, 219] ],
  },

  // 5단계 · 마지막 꽃길
  {
    label: "마지막 꽃길",
    success: "두 사람의 인연을 이어 주셔서 감사합니다",
    speed: 199, delay: 2.2, hug: true, arch: [300, 91, 175],
    help: "하트 3개를 모두 모아 주세요",
    start: [55, 462],
    goal: [330, 120],
    props: [
      ["rose", 57, 386, 86], ["bush", 117, 385, 72], ["pond", 320, 395, 132],
      ["bush", 185, 242, 76], ["rose", 283, 291, 79], ["tulip", 351, 260, 74],
      ["rose", 64, 184, 70], ["bush", 123, 142, 90]
    ],
    rabbits: [
      [344, 3.24, -1],
      {"around": 3, "rx": 66, "ry": 46, "period": 3.4}
    ],
    items: [ ["heart", 219, 389], ["heart", 99, 266], ["heart", 260, 193] ],
  },
];
