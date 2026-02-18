import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import InputPage from './components/InputPage';
import ResultPage from './components/ResultPage';
import './styles/global.css';

const theme = extendTheme({
  config: {
    initialColorMode: 'light',
    useSystemColorMode: false,
  },
  styles: {
    global: {
      body: {
        fontFamily: "'Nunito', 'Microsoft YaHei', sans-serif",
        bg: 'var(--clay-bg)',
      },
    },
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: '700',
        borderRadius: 'var(--border-radius-md)',
      },
    },
    Input: {
      baseStyle: {
        field: {
          borderRadius: 'var(--border-radius-md)',
        },
      },
    },
  },
});

const App = () => {
  return (
    <React.StrictMode>
      <ChakraProvider theme={theme}>
        <Router>
          <Routes>
            <Route path="/" element={<InputPage />} />
            <Route path="/result" element={<ResultPage />} />
          </Routes>
        </Router>
      </ChakraProvider>
    </React.StrictMode>
  );
};

export default App;