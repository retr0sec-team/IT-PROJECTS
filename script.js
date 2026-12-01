/* BIOVAL LAB — interacciones de la web y simulador BIO AI.
   Los valores biométricos de este archivo son sintéticos: no se conecta a un wearable real. */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  // Menú responsive
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.nav-links');

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const opened = navigation.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(opened));
      menuButton.setAttribute('aria-label', opened ? 'Cerrar menú' : 'Abrir menú');
      menuButton.textContent = opened ? '×' : '☰';
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navigation.classList.remove('open');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Abrir menú');
        menuButton.textContent = '☰';
      });
    });
  }

  // BIO AI MONITOR: simulación local, sin lectura de sensores físicos.
  const byId = (id) => document.getElementById(id);
  const requiredIds = ['heart-rate', 'spo2', 'body-temp', 'hrv'];
  if (!requiredIds.every((id) => byId(id))) return;

  const state = {
    linked: false,
    values: [72, 98, 36.6, 54],
    history: Array.from({ length: 36 }, (_, index) => ({
      pulse: 72 + Math.sin(index / 3) * 5,
      hrv: 54 + Math.cos(index / 4) * 7
    }))
  };

  const canvas = byId('bio-chart');
  const context = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const vary = (value, amount, min, max, decimals = 0) =>
    Number(clamp(value + (Math.random() - 0.5) * amount, min, max).toFixed(decimals));

  function updateClock() {
    const clock = byId('monitor-clock');
    if (clock) clock.textContent = new Date().toLocaleTimeString('es-ES');
  }

  function drawChart() {
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = 150;
    const ratio = Math.max(1, window.devicePixelRatio || 1);

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    context.strokeStyle = 'rgba(0, 240, 229, 0.10)';
    context.lineWidth = 1;
    for (let y = 20; y < height; y += 30) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }

    const series = [
      { key: 'pulse', color: '#00f0e5', min: 55, max: 95 },
      { key: 'hrv', color: '#5b9cff', min: 25, max: 85 }
    ];

    series.forEach(({ key, color, min, max }) => {
      context.beginPath();
      state.history.forEach((point, index) => {
        const x = 8 + (index / Math.max(1, state.history.length - 1)) * (width - 16);
        const normalized = clamp((point[key] - min) / (max - min), 0, 1);
        const y = height - 8 - normalized * (height - 16);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.strokeStyle = color;
      context.lineWidth = 1.8;
      context.shadowColor = color;
      context.shadowBlur = 5;
      context.stroke();
      context.shadowBlur = 0;
    });
  }

  function updateMetricLines() {
    const lineIds = ['heart-line', 'spo2-line', 'temp-line', 'hrv-line'];
    lineIds.forEach((id) => {
      const line = byId(id);
      if (!line) return;
      const points = Array.from({ length: 12 }, (_, index) => {
        const x = index * 20;
        const y = clamp(22 + (Math.random() - 0.5) * 17, 5, 39);
        return `${x},${y}`;
      }).join(' ');
      line.setAttribute('points', points);
    });
  }

  function updateAnalysis() {
    const summary = byId('ai-summary');
    const detail = byId('ai-detail');
    const pulse = state.values[0];
    const oxygen = state.values[1];
    const variability = state.values[3];

    if (summary) {
      summary.textContent = pulse > 85
        ? 'Variación reciente del pulso detectada.'
        : variability < 42
          ? 'La HRV simulada muestra una variación descendente.'
          : 'Señales simuladas sin cambios destacados.';
    }
    if (detail) {
      detail.textContent = `Lectura ilustrativa: pulso ${pulse} bpm, SpO₂ ${oxygen}% y HRV ${variability} ms. Son datos sintéticos, no una evaluación clínica.`;
    }
  }

  function update() {
    state.values[0] = vary(state.values[0], 4, 62, 105);
    state.values[1] = vary(state.values[1], 1, 95, 100);
    state.values[2] = vary(state.values[2], 0.2, 36.1, 37.2, 1);
    state.values[3] = vary(state.values[3], 8, 35, 85);

    byId('heart-rate').textContent = String(state.values[0]);
    byId('spo2').textContent = String(state.values[1]);
    byId('body-temp').textContent = state.values[2].toFixed(1);
    byId('hrv').textContent = String(state.values[3]);

    const trend = byId('heart-trend');
    if (trend) {
      trend.textContent = state.values[0] > 82
        ? 'variación al alza'
        : state.values[0] < 68 ? 'variación a la baja' : 'estable';
    }

    state.history.push({ pulse: state.values[0], hrv: state.values[3] });
    if (state.history.length > 36) state.history.shift();

    updateMetricLines();
    updateClock();
    drawChart();
    updateAnalysis();
  }

  const deviceButton = byId('device-toggle');
  if (deviceButton) {
    deviceButton.addEventListener('click', () => {
      state.linked = !state.linked;
      deviceButton.innerHTML = state.linked
        ? 'Desvincular demo <span>×</span>'
        : 'Vincular dispositivo <span>↗</span>';
      const deviceStatus = byId('device-status');
      const monitorState = byId('monitor-state');
      if (deviceStatus) deviceStatus.textContent = state.linked
        ? 'Modo demostración vinculado · sin hardware'
        : 'Fuente de datos: simulador local';
      if (monitorState) monitorState.textContent = state.linked
        ? 'DEMO VINCULADA' : 'SIMULACIÓN ACTIVA';
    });
  }

  const refreshButton = byId('refresh-analysis');
  if (refreshButton) {
    refreshButton.addEventListener('click', () => {
      update();
      const summary = byId('ai-summary');
      if (summary) summary.textContent = 'Análisis de demostración actualizado.';
    });
  }

  update();
  window.addEventListener('resize', drawChart);
  window.setInterval(update, 2200);
});
