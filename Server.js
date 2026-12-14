// Pi Games Server - حکم / شلم / دومینو - 4 نفره 2 به 2
// چیپ مجازی است. هیچ تبدیل چیپ به Pi واقعی وجود ندارد.
// جایزه Pi فقط از طرف توسعه‌دهنده از درآمد تبلیغات پرداخت می‌شود.

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PI_API_KEY = "PUT_YOUR_PI_API_KEY_HERE"; // از Pi Developer Portal می‌گیری
const PORT = process.env.PORT || 3000;

// حافظه موقت میزها - در نسخه نهایی با Redis جایگزین میشه
const rooms = {};
const users = {};

function makeRoomId() { return "room_" + Math.random().toString(36).slice(2, 8); }

// ==================== ابزار مشترک کارت ====================
const SUITS = ['♠','♥','♦','♣'];
const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const RANK_VALUE = { '2':2,'3':3,'4':4,'5':5,'6':6,'7':7,'8':8,'9':9,'10':10,'J':11,'Q':12,'K':13,'A':14 };

function createDeck(){
  let deck = [];
  SUITS.forEach(s => RANKS.forEach(r => deck.push({ suit: s, rank: r, value: RANK_VALUE[r], id: r+s })));
  for(let i=deck.length-1;i>0;i--){ let j=Math.floor(Math.random()*(i+1)); [deck[i],deck[j]]=[deck[j],deck[i]]; }
  return deck;
}
function canPlayCard(hand, card, leadSuit){
  if(!leadSuit) return true;
  const hasLeadSuit = hand.some(c => c.suit === leadSuit);
  if(hasLeadSuit && card.suit !== leadSuit) return false;
  return true;
}
function getTrickWinner(trick, trump, leadSuit){
  let best = trick[0];
  for(let play of trick){
    if(play.card.suit === trump && best.card.suit !== trump){ best = play; }
    else if(play.card.suit === trump && best.card.suit === trump){ if(play.card.value > best.card.value