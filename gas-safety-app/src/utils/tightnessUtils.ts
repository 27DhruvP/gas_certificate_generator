/**
 * Utility for formatting UK Gas Installation Tightness Test Results (IGEM/UP/1B)
 */

export function calculateTightnessDrop(startStr: string, finishStr: string): {
  drop: number | null;
  statusText: string;
  isSatisfactory: boolean;
} {
  const start = parseFloat(startStr);
  const finish = parseFloat(finishStr);

  if (isNaN(start) || isNaN(finish)) {
    return {
      drop: null,
      statusText: 'ENTER VALID READINGS',
      isSatisfactory: true,
    };
  }

  const drop = Math.round((start - finish) * 100) / 100;

  if (Math.abs(drop) < 0.01) {
    return {
      drop: 0,
      statusText: 'ZERO DROP (NO DROP OVER 2 MINS)',
      isSatisfactory: true,
    };
  }

  if (drop > 0) {
    // Permissible drop for existing installations with appliances connected
    if (drop <= 4.0) {
      return {
        drop,
        statusText: `PERMISSIBLE DROP (${drop.toFixed(2)} MBAR), NO SMELL OF GAS`,
        isSatisfactory: true,
      };
    }
    return {
      drop,
      statusText: `EXCESSIVE DROP (${drop.toFixed(2)} MBAR) - INVESTIGATE LEAK`,
      isSatisfactory: false,
    };
  }

  // Thermal expansion or gauge fluctuation
  return {
    drop,
    statusText: `PRESSURE STABLE (${finish} MBAR), NO SMELL OF GAS`,
    isSatisfactory: true,
  };
}

export function formatTightnessNote(startStr: string, finishStr: string): string {
  const cleanStart = (startStr || '').trim();
  const cleanFinish = (finishStr || '').trim();

  if (!cleanStart && !cleanFinish) {
    return '';
  }

  const { statusText } = calculateTightnessDrop(cleanStart, cleanFinish);

  return `* TIGHTNESS TEST RESULTS: START - ${cleanStart || '--'} MBAR, FINISH - ${cleanFinish || '--'} MBAR, ${statusText}`;
}

export function updateNotesWithTightness(currentNotes: string, startStr: string, finishStr: string): string {
  const newTightnessLine = formatTightnessNote(startStr, finishStr);
  
  if (!currentNotes || currentNotes.trim() === '') {
    return newTightnessLine;
  }

  const lines = currentNotes.split('\n');
  const tightnessIndex = lines.findIndex((line) =>
    line.toUpperCase().includes('TIGHTNESS TEST')
  );

  if (!newTightnessLine) {
    if (tightnessIndex !== -1) {
      lines.splice(tightnessIndex, 1);
      return lines.join('\n').trim();
    }
    return currentNotes;
  }

  if (tightnessIndex !== -1) {
    lines[tightnessIndex] = newTightnessLine;
    return lines.join('\n');
  }

  return `${currentNotes}\n${newTightnessLine}`;
}
