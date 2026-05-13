from django.contrib import admin

from .models import Article


@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "sentiment", "created_at", "user")
    list_filter = ("category", "sentiment", "created_at")
    search_fields = ("title", "summary", "original_text", "url")
    readonly_fields = ("created_at",)
