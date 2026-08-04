"""
CampusBrain Backend Utils Module
Contains document ingestion and utility functions.
"""

from .ingestion import DocumentIngestion, ingest_uploaded_files

__all__ = [
    'DocumentIngestion',
    'ingest_uploaded_files'
]
