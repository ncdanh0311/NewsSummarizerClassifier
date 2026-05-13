import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LinkIcon from '@mui/icons-material/Link';
import NewspaperIcon from '@mui/icons-material/Newspaper';
import SearchIcon from '@mui/icons-material/Search';
import axios from 'axios';
import Header from '../components/Header';

axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000';
axios.defaults.timeout = 90000;

const CATEGORIES = ['', 'Technology', 'Business', 'Sports', 'Politics', 'Health', 'Entertainment', 'Science', 'World', 'Education'];
const SENTIMENTS = ['', 'Positive', 'Neutral', 'Negative'];

const emptyStats = {
  total_articles: 0,
  category_counts: {},
  sentiment_counts: {},
  recent_articles: [],
};

function StatCard({ label, value, helper }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e5e7eb', background: '#fff' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>{value}</Typography>
      {helper && <Typography variant="caption" color="text.secondary">{helper}</Typography>}
    </Paper>
  );
}

function ResultCards({ article }) {
  if (!article) {
    return (
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px dashed #cbd5e1', background: '#f8fafc', minHeight: 260 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Analysis Results</Typography>
        <Typography color="text.secondary">
          Paste a news article or provide a URL. The AI workflow will extract content, clean it, summarize it, classify the topic, score sentiment, pull keywords, and save the result.
        </Typography>
      </Paper>
    );
  }

  return (
    <Stack spacing={2}>
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid #dbeafe', background: '#eff6ff' }}>
        <Typography variant="overline" sx={{ color: '#1d4ed8', fontWeight: 800 }}>AI Headline</Typography>
        <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>{article.title}</Typography>
      </Paper>
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid #e5e7eb' }}>
        <Typography variant="subtitle2" color="text.secondary">Summary</Typography>
        <Typography sx={{ mt: 1, lineHeight: 1.7 }}>{article.summary}</Typography>
      </Paper>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e5e7eb' }}>
          <Typography variant="subtitle2" color="text.secondary">Category</Typography>
          <Chip label={article.category} sx={{ mt: 1, fontWeight: 800, background: '#ccfbf1', color: '#0f766e' }} />
        </Paper>
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e5e7eb' }}>
          <Typography variant="subtitle2" color="text.secondary">Sentiment</Typography>
          <Chip label={article.sentiment} sx={{ mt: 1, fontWeight: 800, background: sentimentColor(article.sentiment).bg, color: sentimentColor(article.sentiment).fg }} />
        </Paper>
      </Box>
      <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e5e7eb' }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Keywords</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {article.keywords.map((keyword) => <Chip key={keyword} label={keyword} variant="outlined" />)}
        </Stack>
      </Paper>
    </Stack>
  );
}

function sentimentColor(sentiment) {
  if (sentiment === 'Positive') return { bg: '#dcfce7', fg: '#166534' };
  if (sentiment === 'Negative') return { bg: '#fee2e2', fg: '#991b1b' };
  return { bg: '#fef9c3', fg: '#854d0e' };
}

function Bars({ data, palette }) {
  const entries = Object.entries(data || {});
  const max = Math.max(...entries.map(([, value]) => value), 1);

  if (!entries.length) {
    return <Typography color="text.secondary">No chart data yet.</Typography>;
  }

  return (
    <Stack spacing={1.5}>
      {entries.map(([label, value], index) => (
        <Box key={label}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2">{label}</Typography>
            <Typography variant="body2" fontWeight={700}>{value}</Typography>
          </Box>
          <Box sx={{ height: 10, borderRadius: 999, background: '#e5e7eb', overflow: 'hidden' }}>
            <Box sx={{ width: `${(value / max) * 100}%`, height: '100%', background: palette[index % palette.length] }} />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

export default function Home() {
  const [activeView, setActiveView] = useState('analyze');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [article, setArticle] = useState(null);
  const [articles, setArticles] = useState([]);
  const [stats, setStats] = useState(emptyStats);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', category: '', sentiment: '' });

  const fetchArticles = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const response = await axios.get('/api/articles', { params: filters });
      setArticles(response.data);
    } catch (err) {
      setError(readError(err, 'Could not load article history.'));
    } finally {
      setHistoryLoading(false);
    }
  }, [filters]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get('/api/articles/stats');
      setStats(response.data);
    } catch (err) {
      setError(readError(err, 'Could not load dashboard statistics.'));
    }
  }, []);

  useEffect(() => {
    fetchArticles();
    fetchStats();
  }, [fetchArticles, fetchStats]);

  const canAnalyze = useMemo(() => text.trim().length >= 80 || url.trim().length > 0, [text, url]);

  async function handleAnalyze(event) {
    event.preventDefault();
    if (!canAnalyze) {
      setError('Paste at least 80 characters of article text or enter a valid article URL.');
      return;
    }

    setLoading(true);
    setError('');
    setArticle(null);

    try {
      const payload = {
        text: text.trim(),
        url: url.trim(),
      };
      const response = await axios.post('/api/articles/analyze', payload);
      setArticle(response.data);
      setText('');
      setUrl('');
      setActiveView('analyze');
      await fetchArticles();
      await fetchStats();
    } catch (err) {
      setError(readError(err, 'The article could not be analyzed.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    try {
      await axios.delete(`/api/articles/${id}`);
      if (article?.id === id) setArticle(null);
      await fetchArticles();
      await fetchStats();
    } catch (err) {
      setError(readError(err, 'Could not delete this article.'));
    }
  }

  return (
    <>
      <Header activeView={activeView} onViewChange={setActiveView} />
      <Box sx={{ background: '#f1f5f9', minHeight: '100vh', py: { xs: 3, md: 5 } }}>
        <Container maxWidth="xl">
          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
          {activeView === 'analyze' && (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '0.95fr 1.05fr' }, gap: 3, alignItems: 'start' }}>
              <Paper component="form" onSubmit={handleAnalyze} elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, border: '1px solid #e5e7eb' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
                  <NewspaperIcon sx={{ color: '#0f766e' }} />
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>Analyze a News Article</Typography>
                </Box>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                  Paste the full article text, or provide a URL and let the backend extract the readable article content.
                </Typography>
                <TextField
                  fullWidth
                  label="Article URL"
                  placeholder="https://news.example.com/story"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  InputProps={{ startAdornment: <LinkIcon sx={{ color: '#64748b', mr: 1 }} /> }}
                  sx={{ mb: 2 }}
                />
                <TextField
                  fullWidth
                  multiline
                  minRows={12}
                  label="Article text"
                  placeholder="Paste a news article here..."
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  sx={{ mb: 2 }}
                />
                {loading && <LinearProgress sx={{ mb: 2, borderRadius: 999 }} />}
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
                  disabled={loading || !canAnalyze}
                  sx={{ borderRadius: 2, py: 1.4, px: 2.5, fontWeight: 800, background: '#0f766e', '&:hover': { background: '#115e59' } }}
                >
                  {loading ? 'Analyzing News' : 'Analyze Article'}
                </Button>
              </Paper>
              <ResultCards article={article} />
            </Box>
          )}
          {activeView === 'history' && (
            <HistoryView
              articles={articles}
              filters={filters}
              setFilters={setFilters}
              loading={historyLoading}
              onDelete={handleDelete}
            />
          )}
          {activeView === 'analytics' && <AnalyticsView stats={stats} />}
        </Container>
      </Box>
    </>
  );
}

function HistoryView({ articles, filters, setFilters, loading, onDelete }) {
  return (
    <Stack spacing={3}>
      <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, borderRadius: 2, border: '1px solid #e5e7eb' }}>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>Article History</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.5fr 1fr 1fr' }, gap: 2 }}>
          <TextField
            label="Search articles"
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            InputProps={{ startAdornment: <SearchIcon sx={{ color: '#64748b', mr: 1 }} /> }}
          />
          <FormControl>
            <InputLabel>Category</InputLabel>
            <Select label="Category" value={filters.category} onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}>
              {CATEGORIES.map((category) => <MenuItem key={category || 'all'} value={category}>{category || 'All categories'}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl>
            <InputLabel>Sentiment</InputLabel>
            <Select label="Sentiment" value={filters.sentiment} onChange={(event) => setFilters((prev) => ({ ...prev, sentiment: event.target.value }))}>
              {SENTIMENTS.map((sentiment) => <MenuItem key={sentiment || 'all'} value={sentiment}>{sentiment || 'All sentiments'}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>
      </Paper>
      {loading ? <LinearProgress /> : null}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        {articles.map((item) => (
          <Paper key={item.id} elevation={0} sx={{ p: 2.5, borderRadius: 2, border: '1px solid #e5e7eb' }}>
            <Stack direction="row" justifyContent="space-between" gap={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{item.title}</Typography>
                <Typography variant="caption" color="text.secondary">{new Date(item.created_at).toLocaleString()}</Typography>
              </Box>
              <Button aria-label="Delete article" onClick={() => onDelete(item.id)} sx={{ minWidth: 40, color: '#991b1b' }}>
                <DeleteOutlineIcon />
              </Button>
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ my: 1.5 }}>
              <Chip size="small" label={item.category} sx={{ background: '#ccfbf1', color: '#0f766e', fontWeight: 700 }} />
              <Chip size="small" label={item.sentiment} sx={{ background: sentimentColor(item.sentiment).bg, color: sentimentColor(item.sentiment).fg, fontWeight: 700 }} />
            </Stack>
            <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>{item.summary}</Typography>
            <Divider sx={{ my: 1.5 }} />
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {item.keywords.map((keyword) => <Chip key={`${item.id}-${keyword}`} size="small" label={keyword} variant="outlined" />)}
            </Stack>
          </Paper>
        ))}
      </Box>
      {!loading && !articles.length && (
        <Paper elevation={0} sx={{ p: 4, borderRadius: 2, border: '1px dashed #cbd5e1', textAlign: 'center' }}>
          <Typography color="text.secondary">No matching articles found.</Typography>
        </Paper>
      )}
    </Stack>
  );
}

function AnalyticsView({ stats }) {
  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
        <StatCard label="Analyzed Articles" value={stats.total_articles} helper="Saved in article history" />
        <StatCard label="Top Category" value={topLabel(stats.category_counts)} helper="Most frequent classification" />
        <StatCard label="Top Sentiment" value={topLabel(stats.sentiment_counts)} helper="Dominant tone" />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
        <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid #e5e7eb' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Category Mix</Typography>
          <Bars data={stats.category_counts} palette={['#14b8a6', '#2563eb', '#7c3aed', '#f59e0b']} />
        </Paper>
        <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid #e5e7eb' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Sentiment Mix</Typography>
          <Bars data={stats.sentiment_counts} palette={['#16a34a', '#ca8a04', '#dc2626']} />
        </Paper>
      </Box>
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2, border: '1px solid #e5e7eb' }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Recent Analyses</Typography>
        <Stack spacing={1.5}>
          {stats.recent_articles.length ? stats.recent_articles.map((item) => (
            <Box key={item.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
              <Typography sx={{ fontWeight: 700 }}>{item.title}</Typography>
              <Chip size="small" label={item.category} variant="outlined" />
            </Box>
          )) : <Typography color="text.secondary">Analyze an article to populate this dashboard.</Typography>}
        </Stack>
      </Paper>
    </Stack>
  );
}

function topLabel(data) {
  const entries = Object.entries(data || {});
  if (!entries.length) return 'None';
  return entries.sort((a, b) => b[1] - a[1])[0][0];
}

function readError(err, fallback) {
  if (err.response?.data?.error) return err.response.data.error;
  if (err.response?.data?.non_field_errors?.length) return err.response.data.non_field_errors[0];
  if (err.message) return err.message;
  return fallback;
}
