import { fileURLToPath } from "node:url"

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  transpilePackages: ["@workspace/ui"],
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.mattiavalerio.dev" }],
        destination: "https://mattiavalerio.dev/:path*",
        permanent: true,
      },
      {
        source: "/lavori/:path*",
        destination: "/it#projects",
        permanent: true,
      },
      {
        source: "/servizi",
        destination: "/it#contact",
        permanent: true,
      },
      {
        source: "/sviluppo-software-portogruaro",
        destination: "/it#contact",
        permanent: true,
      },
      {
        source: "/applicazioni-web-portogruaro",
        destination: "/it#contact",
        permanent: true,
      },
    ]
  },
}

export default nextConfig
