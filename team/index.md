---
title: Team
nav:
  order: 3
  tooltip: 연구실 구성원
---

# {% include icon.html icon="fa-solid fa-users" %}Team

과학계산연구실을 함께 만들어 가는 사람들입니다.

{% include section.html %}

<h2 class="team-group">지도교수</h2>
<div class="team-row">
{% include list.html data="members" component="portrait" filter="role == 'principal-investigator'" %}
</div>

<h2 class="team-group">박사과정</h2>
<div class="team-row">
{% include list.html data="members" component="portrait" filter="description == '박사과정'" %}
</div>

<h2 class="team-group">석사과정</h2>
<div class="team-row">
{% include list.html data="members" component="portrait" filter="description == '석사과정'" %}
</div>
