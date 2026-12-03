#!/usr/bin/env node
/**
 * Генератор PNG иконок для PWA
 * Создаёт иконки с палаткой и котелком (толстые линии для читаемости)
 */

import { createCanvas } from 'canvas';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SIZES = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 }
];

const BG_COLOR = '#1c4532'; // Тёмно-зелёный фон
const LINE_COLOR = '#f0f9ff'; // Почти белый для линий

function drawTentAndPot(ctx, size) {
  const centerX = size / 2;
  const centerY = size / 2;
  const scale = size / 512; // Масштабирование относительно 512px
  
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, size, size);
  
  ctx.strokeStyle = LINE_COLOR;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  // Толщина линий: 7-8% от размера
  const strokeWidth = size * 0.075;
  ctx.lineWidth = strokeWidth;
  
  // === ПАЛАТКА (слева) ===
  const tentX = centerX - size * 0.18;
  const tentY = centerY + size * 0.15;
  const tentWidth = size * 0.32;
  const tentHeight = size * 0.35;
  
  // Треугольник палатки
  ctx.beginPath();
  ctx.moveTo(tentX - tentWidth / 2, tentY);
  ctx.lineTo(tentX, tentY - tentHeight);
  ctx.lineTo(tentX + tentWidth / 2, tentY);
  ctx.closePath();
  ctx.stroke();
  
  // Перекрещенные стойки сверху
  const poleLength = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(tentX - poleLength / 2, tentY - tentHeight - poleLength / 2);
  ctx.lineTo(tentX + poleLength / 2, tentY - tentHeight + poleLength / 2);
  ctx.moveTo(tentX + poleLength / 2, tentY - tentHeight - poleLength / 2);
  ctx.lineTo(tentX - poleLength / 2, tentY - tentHeight + poleLength / 2);
  ctx.stroke();
  
  // Вход в палатку (тёмный треугольник)
  ctx.fillStyle = '#0f291e';
  ctx.beginPath();
  ctx.moveTo(tentX - tentWidth * 0.15, tentY);
  ctx.lineTo(tentX, tentY - tentHeight * 0.5);
  ctx.lineTo(tentX + tentWidth * 0.15, tentY);
  ctx.closePath();
  ctx.fill();
  
  // === КОТЕЛОК НА ТРЕНОГЕ (справа) ===
  const potX = centerX + size * 0.22;
  const potY = centerY + size * 0.05;
  const potRadius = size * 0.09;
  
  // Тренога (три линии)
  const tripodHeight = size * 0.25;
  const tripodWidth = size * 0.15;
  
  ctx.beginPath();
  // Левая ножка
  ctx.moveTo(potX - tripodWidth, potY + tripodHeight);
  ctx.lineTo(potX, potY - size * 0.05);
  // Правая ножка
  ctx.moveTo(potX + tripodWidth, potY + tripodHeight);
  ctx.lineTo(potX, potY - size * 0.05);
  // Центральная стойка
  ctx.moveTo(potX, potY + tripodHeight);
  ctx.lineTo(potX, potY - size * 0.15);
  ctx.stroke();
  
  // Котелок (круг)
  ctx.beginPath();
  ctx.arc(potX, potY, potRadius, 0, Math.PI * 2);
  ctx.stroke();
  
  // Дужка котелка
  ctx.beginPath();
  ctx.arc(potX, potY - potRadius * 0.3, potRadius * 0.8, Math.PI * 0.8, Math.PI * 0.2);
  ctx.stroke();
  
  // Огонь под котелком (два язычка пламени)
  const flameY = potY + potRadius + size * 0.03;
  ctx.lineWidth = strokeWidth * 0.7;
  
  ctx.beginPath();
  // Левый язычок
  ctx.moveTo(potX - size * 0.04, flameY + size * 0.08);
  ctx.quadraticCurveTo(potX - size * 0.02, flameY, potX - size * 0.01, flameY + size * 0.04);
  // Правый язычок
  ctx.moveTo(potX + size * 0.01, flameY + size * 0.08);
  ctx.quadraticCurveTo(potX + size * 0.03, flameY, potX + size * 0.04, flameY + size * 0.04);
  ctx.stroke();
}

function generateIcon(size, outputPath) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  drawTentAndPot(ctx, size);
  
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(outputPath, buffer);
  console.log(`✓ Создана иконка: ${outputPath} (${size}x${size})`);
}

console.log('🎨 Генерация PNG иконок...\n');

const publicDir = path.join(__dirname, '..', 'public');

for (const { name, size } of SIZES) {
  const outputPath = path.join(publicDir, name);
  generateIcon(size, outputPath);
}

console.log('\n✅ Все иконки успешно созданы!');
