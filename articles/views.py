from django.db.models import Count, Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Article
from .serializers import ArticleAnalyzeSerializer, ArticleSerializer
from .services import analyze_article, clean_article_text, extract_article_from_url


class ArticleAnalyzeAPIView(APIView):
    def post(self, request):
        serializer = ArticleAnalyzeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        text = serializer.validated_data.get("text", "").strip()
        url = serializer.validated_data.get("url", "").strip()
        extracted_title = ""

        if url and not text:
            try:
                extracted = extract_article_from_url(url)
                text = extracted["text"]
                extracted_title = extracted["title"]
            except Exception as exc:
                return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        text = clean_article_text(text)
        result = analyze_article(text)
        title = result["headline"] or extracted_title

        article = Article.objects.create(
            title=title,
            url=url,
            original_text=text,
            summary=result["summary"],
            category=result["category"],
            sentiment=result["sentiment"],
            keywords=result["keywords"],
            user=request.user if request.user.is_authenticated else None,
        )

        return Response(ArticleSerializer(article).data, status=status.HTTP_201_CREATED)


class ArticleListAPIView(APIView):
    def get(self, request):
        queryset = Article.objects.all()

        if request.user.is_authenticated:
            queryset = queryset.filter(Q(user=request.user) | Q(user__isnull=True))

        search = request.query_params.get("search", "").strip()
        category = request.query_params.get("category", "").strip()
        sentiment = request.query_params.get("sentiment", "").strip()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(summary__icontains=search)
                | Q(original_text__icontains=search)
                | Q(url__icontains=search)
            )
        if category:
            queryset = queryset.filter(category=category)
        if sentiment:
            queryset = queryset.filter(sentiment=sentiment)

        serializer = ArticleSerializer(queryset[:100], many=True)
        return Response(serializer.data)


class ArticleDetailAPIView(APIView):
    def get_object(self, request, article_id):
        queryset = Article.objects.all()
        if request.user.is_authenticated:
            queryset = queryset.filter(Q(user=request.user) | Q(user__isnull=True))
        return queryset.filter(pk=article_id).first()

    def get(self, request, article_id):
        article = self.get_object(request, article_id)
        if not article:
            return Response({"error": "Article not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(ArticleSerializer(article).data)

    def delete(self, request, article_id):
        article = self.get_object(request, article_id)
        if not article:
            return Response({"error": "Article not found."}, status=status.HTTP_404_NOT_FOUND)
        if article.user_id and article.user_id != request.user.id:
            return Response({"error": "You cannot delete this article."}, status=status.HTTP_403_FORBIDDEN)
        article.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ArticleStatsAPIView(APIView):
    def get(self, request):
        queryset = Article.objects.all()
        if request.user.is_authenticated:
            queryset = queryset.filter(Q(user=request.user) | Q(user__isnull=True))

        total = queryset.count()
        category_counts = dict(queryset.values_list("category").annotate(count=Count("id")))
        sentiment_counts = dict(queryset.values_list("sentiment").annotate(count=Count("id")))
        recent = ArticleSerializer(queryset[:5], many=True).data

        return Response(
            {
                "total_articles": total,
                "category_counts": category_counts,
                "sentiment_counts": sentiment_counts,
                "recent_articles": recent,
            }
        )
