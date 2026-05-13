from django.urls import path

from .views import ArticleAnalyzeAPIView, ArticleDetailAPIView, ArticleListAPIView, ArticleStatsAPIView


urlpatterns = [
    path("articles/analyze", ArticleAnalyzeAPIView.as_view(), name="article-analyze"),
    path("articles", ArticleListAPIView.as_view(), name="article-list"),
    path("articles/stats", ArticleStatsAPIView.as_view(), name="article-stats"),
    path("articles/<int:article_id>", ArticleDetailAPIView.as_view(), name="article-detail"),
    path("articles/analyze/", ArticleAnalyzeAPIView.as_view(), name="article-analyze-slash"),
    path("articles/", ArticleListAPIView.as_view(), name="article-list-slash"),
    path("articles/stats/", ArticleStatsAPIView.as_view(), name="article-stats-slash"),
    path("articles/<int:article_id>/", ArticleDetailAPIView.as_view(), name="article-detail-slash"),
]
