import { notFound } from 'next/navigation'

// Any /blog/<address> that has no article folder of its own lands here
// and shows the real 404 page. Real articles live in their own folders
// (for example src/app/blog/best-gpu-1440p-gaming-2025).
export default function UnknownBlogPost() {
  notFound()
}
