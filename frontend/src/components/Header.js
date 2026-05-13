import React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import NewspaperIcon from '@mui/icons-material/Newspaper';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import HistoryIcon from '@mui/icons-material/History';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

const NAV_ITEMS = [
  { value: 'analyze', label: 'Analyze', icon: <AutoAwesomeIcon /> },
  { value: 'history', label: 'History', icon: <HistoryIcon /> },
  { value: 'analytics', label: 'Analytics', icon: <QueryStatsIcon /> },
];

export default function Header({ activeView, onViewChange }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <AppBar position="sticky" elevation={0} sx={{ background: '#102033', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <Toolbar sx={{ minHeight: 72, px: { xs: 2, md: 4 }, gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1, minWidth: 0 }}>
          <NewspaperIcon sx={{ color: '#5eead4', fontSize: 34 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" noWrap sx={{ fontWeight: 800, letterSpacing: 0, lineHeight: 1.1 }}>
              AI News Summarizer & Classifier
            </Typography>
            {!isMobile && (
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                Summaries, categories, sentiment, keywords, and headlines
              </Typography>
            )}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {NAV_ITEMS.map((item) => (
            <Button
              key={item.value}
              color="inherit"
              startIcon={!isMobile ? item.icon : null}
              onClick={() => onViewChange(item.value)}
              aria-label={item.label}
              sx={{
                minWidth: isMobile ? 42 : 96,
                px: isMobile ? 1 : 2,
                borderRadius: 2,
                color: activeView === item.value ? '#102033' : 'rgba(255,255,255,0.82)',
                background: activeView === item.value ? '#5eead4' : 'transparent',
                '&:hover': {
                  background: activeView === item.value ? '#5eead4' : 'rgba(255,255,255,0.08)',
                },
              }}
            >
              {isMobile ? item.icon : item.label}
            </Button>
          ))}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
