interface BasicFooterProps {
  businessName: string;
  blogHref?: string | null; // Set when the profile has published blog posts
}

export default function BasicFooter({ businessName, blogHref }: BasicFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="basic-footer">
      {blogHref && (
        <p className="basic-footer__links">
          <a href={blogHref}>Blog</a>
        </p>
      )}
      <p>&copy; {currentYear} {businessName}. All rights reserved.</p>
    </footer>
  );
}
