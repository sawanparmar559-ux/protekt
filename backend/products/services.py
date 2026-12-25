def summarize_reviews(reviews):
    text = '\n'.join([review.comment for review in reviews if review.comment])
    return text