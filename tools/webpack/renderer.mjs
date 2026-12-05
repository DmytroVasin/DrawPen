import path from 'node:path';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const rules = [
  {
    test: /\.jsx?$/,
    exclude: /node_modules/,
    use: {
      loader: 'babel-loader',
      options: {
        presets: [['@babel/preset-react', { development: inDev() }]],
      },
    },
  },
  {
    test: /\.s[ac]ss$/i,
    use: [
      { loader: 'style-loader' },
      { loader: 'css-loader' },
      { loader: 'sass-loader' },
    ],
  },
]

function inDev() {
  return process.env.NODE_ENV == 'development';
}

const plugins = [
  new CopyWebpackPlugin({
    patterns: [
      {
        from: path.resolve('src/assets'),
        to: path.resolve('.webpack/renderer/assets'),
      }
    ]
  })
];

export default {
  module: {
    rules,
  },
  plugins,
  devtool: 'inline-source-map',
};
