export const money = (value) => `₹${Number(value).toFixed(2)}`;

export const materialLabel = (material) =>
  material === 'non_latex' ? 'Non-latex' : 'Latex';

export const packLabel = (size) => `${size} ${size === 1 ? 'piece' : 'pieces'}`;

// Turns backend error payloads (string, list or field object) into one message.
export const errorMessage = (data, fallback) => {
  if (Array.isArray(data)) return data[0];
  if (data && typeof data === 'object') {
    return data.detail || Object.values(data).flat().join(' ') || fallback;
  }
  return fallback;
};
