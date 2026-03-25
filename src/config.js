const runtimeConfig =
  typeof window !== 'undefined' && window.__APP_CONFIG__ ? window.__APP_CONFIG__ : {};

const buildTimeConfig = process.env || {};

export const appConfig = {
  ...buildTimeConfig,
  ...runtimeConfig,
};

export function getFacialDb() {
  return Object.entries(appConfig).reduce((accumulator, [key, value]) => {
    if (key.startsWith('REACT_APP_USER_') && value) {
      accumulator[key.replace('REACT_APP_USER_', '')] = value;
    }

    return accumulator;
  }, {});
}
