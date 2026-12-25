<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
<xsl:output method="html" encoding="UTF-8"/>
<xsl:template match="/">
<html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title><xsl:value-of select="/rss/channel/title"/></title>
<style>body{font-family:Poppins,system-ui,sans-serif;margin:0;background:#f4f8fc;color:#16283c}.wrap{max-width:860px;margin:auto;padding:28px 22px 48px}h1{color:#0d1b2e;margin:0 0 6px}.sub{color:#5b6b7d;margin:0 0 24px}.item{background:#fff;border:1px solid #dbe7f3;border-top:4px solid #2e7cc0;border-radius:14px;padding:22px 24px;margin:0 0 18px}.item h2{margin:0 0 6px;font-size:24px;line-height:1.3}.item h2 a{color:#155282;text-decoration:none}.meta{color:#5b6b7d;font-size:14px;margin:0 0 10px}.item p{line-height:1.65}.more{font-weight:700;color:#155282}</style>
</head><body><div class="wrap">
<h1><xsl:value-of select="/rss/channel/title"/></h1>
<p class="sub"><xsl:value-of select="/rss/channel/description"/> This is an RSS feed — paste this page's address into your feed reader to subscribe.</p>
<xsl:for-each select="/rss/channel/item">
<div class="item">
<h2><a><xsl:attribute name="href"><xsl:value-of select="link"/></xsl:attribute><xsl:value-of select="title"/></a></h2>
<p class="meta"><xsl:value-of select="pubDate"/></p>
<p><xsl:value-of select="description"/></p>
<a class="more"><xsl:attribute name="href"><xsl:value-of select="link"/></xsl:attribute>Read the full press release &#8594;</a>
</div>
</xsl:for-each>
</div></body></html>
</xsl:template>
</xsl:stylesheet>
