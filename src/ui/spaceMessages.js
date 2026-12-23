const HOW_TO_FREE = 'Delete old edits in Tassel, or photos and videos on this device.';

export const isOutOfSpace = (error) => error?.name === 'QuotaExceededError';
export const NO_SPACE = `There is not enough space on this device. ${HOW_TO_FREE}`;
export const notAdded = (names) => `There is not enough space on this device, so ${names.map((name) => `"${name}"`).join(', ')} ${names.length > 1 ? 'were' : 'was'} not added. ${HOW_TO_FREE}`;
export const NOT_SAVED = 'Your edit is not saved. This device may be full. Keep Tassel open, delete some photos or videos in your gallery, then come back and tap "Not saved".';
