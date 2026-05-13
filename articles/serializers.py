from rest_framework import serializers

from .models import Article


class ArticleSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)

    class Meta:
        model = Article
        fields = [
            "id",
            "title",
            "url",
            "original_text",
            "summary",
            "category",
            "sentiment",
            "keywords",
            "created_at",
            "user_id",
        ]
        read_only_fields = fields


class ArticleAnalyzeSerializer(serializers.Serializer):
    text = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    url = serializers.URLField(required=False, allow_blank=True)

    def validate(self, attrs):
        text = attrs.get("text", "").strip()
        url = attrs.get("url", "").strip()

        if not text and not url:
            raise serializers.ValidationError("Provide article text or an article URL.")
        if text and len(text) < 80:
            raise serializers.ValidationError("Article text must be at least 80 characters.")
        if len(text) > 30000:
            raise serializers.ValidationError("Article text must be 30,000 characters or fewer.")
        return attrs
