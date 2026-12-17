const isValidIndianMobile = (value) => typeof value === 'string' && /^[6-9]\d{9}$/.test(value);
const isValidIndianPincode = (value) => typeof value === 'string' && /^[1-9]\d{5}$/.test(value);

module.exports = { isValidIndianMobile, isValidIndianPincode };
