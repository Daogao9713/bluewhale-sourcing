import Link from "next/link";
import { company } from "@/lib/xingyueyang";
import "./xy4/design.css";
export default function XingyueyangFooter() {
  return (
    <footer className="ux-foot">
      <div className="ux-wrap">
        <div>
          <strong>{company.nameZh}</strong>
          <p>{company.address}</p>
          <p>
            {company.contact}　
            <a href={"tel:" + company.phone}>{company.phone}</a>　 QQ{" "}
            {company.qq}
          </p>
        </div>
        <nav aria-label="页脚">
          <Link prefetch={false} href="/power-plant">
            电厂导览
          </Link>
          <Link prefetch={false} href="/smart-factory">
            智慧工厂
          </Link>
          <Link prefetch={false} href="/technology">
            技术中心
          </Link>
          <Link prefetch={false} href="/products">
            产品中心
          </Link>
          <Link prefetch={false} href="/solutions">
            行业方案
          </Link>
          <Link prefetch={false} href="/cases">
            工程案例
          </Link>
          <Link prefetch={false} href="/news">
            公司动态
          </Link>
          <Link prefetch={false} href="/about">
            关于我们
          </Link>
          <Link prefetch={false} href="/contact">
            联系我们
          </Link>
        </nav>
        <Link className="ux-btn" href="/inquiry">
          提交项目需求　↗
        </Link>
        <small>
          © {new Date().getFullYear()} {company.nameZh}　 ·　 UNIVERSE TECH　
          /　 Website Design by GT
        </small>
      </div>
    </footer>
  );
}
