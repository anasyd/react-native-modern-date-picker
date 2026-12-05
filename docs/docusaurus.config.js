const repo = 'https://github.com/anasyd/react-native-modern-date-picker';

const latestVersion = require('./versions.json')[0];

module.exports = {
  title: 'React Native Modern Date Picker',
  url: 'https://anasyd.github.io',
  baseUrl: '/react-native-modern-date-picker/',
  organizationName: 'anasyd',
  projectName: 'react-native-modern-date-picker',
  trailingSlash: true,
  markdown: { format: 'md' },
  onBrokenLinks: 'throw',
  presets: [
    ['classic', {
      blog: false,
      theme: { customCss: './src/css/custom.css' },
      docs: {
        path: '.',
        include: ['index.md'],
        routeBasePath: '/',
        sidebarPath: false,
        lastVersion: latestVersion,
        versions: {
          current: { label: 'Next', path: 'next', banner: 'unreleased' },
          [latestVersion]: { label: `${latestVersion} (Latest)`, path: '' },
        },
      },
    }],
  ],
  themeConfig: {
    navbar: {
      title: 'Modern Date Picker',
      items: [
        { type: 'docsVersionDropdown', position: 'left' },
        { href: repo, label: 'GitHub', position: 'right' },
        {
          href: 'https://www.npmjs.com/package/@anasyd/react-native-modern-date-picker',
          label: 'npm',
          position: 'right',
        },
      ],
    },
  },
};
