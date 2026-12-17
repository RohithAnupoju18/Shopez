const Setting = require('../models/Setting');

const DEFAULTS = {
  storeName: 'ShopEZ',
  commissionRate: 10, // % taken by platform from each seller sale
  shippingFee: 40,
  freeShippingThreshold: 500,
  returnWindowDays: 7,
};

async function getSettings() {
  const doc = await Setting.findOne({ key: 'global' });
  return { ...DEFAULTS, ...(doc ? doc.value : {}) };
}

async function saveSettings(patch) {
  const current = await getSettings();
  const value = { ...current };
  for (const k of Object.keys(DEFAULTS)) {
    if (patch[k] !== undefined) value[k] = typeof DEFAULTS[k] === 'number' ? Number(patch[k]) : patch[k];
  }
  await Setting.findOneAndUpdate({ key: 'global' }, { value }, { upsert: true, new: true });
  return value;
}

module.exports = { getSettings, saveSettings, DEFAULTS };
