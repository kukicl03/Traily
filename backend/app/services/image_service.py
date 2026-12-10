"""Owner: Luka. Image storage for POST /api/uploads/images.

To do: accept jpg/png/webp up to 5 MB, upload to Cloudinary when CLOUDINARY_URL is set,
otherwise save to UPLOAD_DIR and serve it; return the public URL. The database stores only the
URL (VARCHAR 500). Spec: images must live outside the container filesystem in production
(Cloudinary or the DB), so the local folder is for development only.
"""
