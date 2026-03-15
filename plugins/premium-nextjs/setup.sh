#!/bin/bash
# Premium Next.js Plugin Setup
# Installs Python dependencies for BM25 design search engine

set -e

echo "Installing Python dependencies for design search..."
pip3 install --user nltk 2>/dev/null || pip install --user nltk 2>/dev/null

echo "Downloading NLTK data..."
python3 -c "import nltk; nltk.download('punkt', quiet=True); nltk.download('stopwords', quiet=True)" 2>/dev/null

echo "Premium Next.js plugin setup complete."
