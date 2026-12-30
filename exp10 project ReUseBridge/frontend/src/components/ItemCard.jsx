import { Link } from "react-router-dom";
import { getCategoryFallbackImage, getStatusBadgeClass } from "../utils/constants";

export default function ItemCard({ item }) {
    const fallbackSrc = getCategoryFallbackImage(item.category);
    const imgSrc = item.imageUrl || fallbackSrc;

    return (
        <article className="item-card">
            <Link to={`/items/${item._id}`} className="item-card-image">
                <img
                    src={imgSrc}
                    alt={item.title}
                    onError={(e) => {
                        if (e.currentTarget.src !== fallbackSrc) {
                            e.currentTarget.src = fallbackSrc;
                        }
                    }}
                />
                <span className={`item-card-status ${getStatusBadgeClass(item.status)}`}>
                    {item.status}
                </span>
            </Link>

            <div className="item-card-body">
                <div className="item-card-meta-top">
                    <span className="item-category-label">{item.category}</span>
                    <span>{item.condition}</span>
                </div>

                <Link to={`/items/${item._id}`} className="item-card-title">
                    {item.title}
                </Link>

                <p className="item-card-desc">{item.description}</p>

                <div className="item-card-footer">
                    <span>{item.location}</span>
                    <Link to={`/items/${item._id}`} style={{ fontWeight: 600 }}>
                        View →
                    </Link>
                </div>
            </div>
        </article>
    );
}
