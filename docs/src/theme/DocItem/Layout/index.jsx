import React from 'react';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {useWindowSize} from '@docusaurus/theme-common';
import ContentVisibility from '@theme/ContentVisibility';
import DocBreadcrumbs from '@theme/DocBreadcrumbs';
import DocItemContent from '@theme/DocItem/Content';
import DocItemFooter from '@theme/DocItem/Footer';
import DocItemPaginator from '@theme/DocItem/Paginator';
import DocItemTOCDesktop from '@theme/DocItem/TOC/Desktop';
import DocItemTOCMobile from '@theme/DocItem/TOC/Mobile';
import DocVersionBadge from '@theme/DocVersionBadge';
import DocVersionBanner from '@theme/DocVersionBanner';

export default function DocItemLayout({children}) {
  const {frontMatter, metadata, toc} = useDoc();
  const windowSize = useWindowSize();
  const showSections = !frontMatter.hide_table_of_contents && toc.length > 0;

  return (
    <div className="row">
      {showSections && windowSize !== 'mobile' && (
        <aside className="col col--3" aria-label="On this page">
          <DocItemTOCDesktop />
        </aside>
      )}
      <div className="col" style={{minWidth: 0}}>
        <ContentVisibility metadata={metadata} />
        <DocVersionBanner />
        <article>
          <DocBreadcrumbs />
          <DocVersionBadge />
          {showSections && <DocItemTOCMobile />}
          <DocItemContent>{children}</DocItemContent>
          <DocItemFooter />
        </article>
        <DocItemPaginator />
      </div>
    </div>
  );
}
