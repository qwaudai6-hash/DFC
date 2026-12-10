import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/dfc_models.dart';
import '../providers/dfc_provider.dart';
import '../theme/apple_theme.dart';
import 'motion.dart';
import 'dfc_image.dart';

Future<void> showProductCustomizeSheet(BuildContext context, MenuProduct product) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _ProductCustomizeSheet(product: product),
  );
}

class _ProductCustomizeSheet extends StatefulWidget {
  final MenuProduct product;

  const _ProductCustomizeSheet({required this.product});

  @override
  State<_ProductCustomizeSheet> createState() => _ProductCustomizeSheetState();
}

class _ProductCustomizeSheetState extends State<_ProductCustomizeSheet> {
  ProductVariant? selectedVariant;
  final Map<String, List<String>> selectedByGroup = {};
  final TextEditingController instructionsController = TextEditingController();
  int quantity = 1;

  @override
  void initState() {
    super.initState();
    if (widget.product.variants.isNotEmpty) {
      selectedVariant = widget.product.variants.firstWhere(
        (v) => v.isDefault,
        orElse: () => widget.product.variants.first,
      );
    }
    for (final g in widget.product.addonGroups) {
      if (g.isRequired && g.options.isNotEmpty) {
        final def = g.options.firstWhere(
          (o) => o.isDefault,
          orElse: () => g.options.first,
        );
        selectedByGroup[g.id] = [def.id];
      } else {
        selectedByGroup[g.id] = [];
      }
    }
  }

  @override
  void dispose() {
    instructionsController.dispose();
    super.dispose();
  }

  List<SelectedAddon> get _selectedAddons {
    final result = <SelectedAddon>[];
    for (final g in widget.product.addonGroups) {
      final ids = selectedByGroup[g.id] ?? [];
      for (final opt in g.options) {
        if (ids.contains(opt.id)) {
          result.add(SelectedAddon(
            groupId: g.id,
            groupName: g.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDelta: opt.priceDelta,
          ));
        }
      }
    }
    return result;
  }

  int get _unitPrice {
    final base = selectedVariant?.price ?? widget.product.basePrice;
    final delta = _selectedAddons.fold(0, (sum, a) => sum + a.priceDelta);
    return base + delta;
  }

  void _toggleOption(AddonGroup group, AddonOption option) {
    setState(() {
      final current = List<String>.from(selectedByGroup[group.id] ?? []);
      if (group.maxSelect == 1) {
        if (current.contains(option.id) && !group.isRequired) {
          selectedByGroup[group.id] = [];
        } else {
          selectedByGroup[group.id] = [option.id];
        }
      } else {
        if (current.contains(option.id)) {
          current.remove(option.id);
        } else if (current.length < group.maxSelect) {
          current.add(option.id);
        }
        selectedByGroup[group.id] = current;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.product;
    final lineTotal = _unitPrice * quantity;

    return Container(
      height: MediaQuery.of(context).size.height * 0.9,
      decoration: BoxDecoration(
        color: context.apple.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
      ),
      child: Column(
        children: [
          // Top Studio Food Image Banner
          ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
            child: Stack(
              children: [
                SizedBox(
                  height: 210,
                  width: double.infinity,
                  child: DfcFoodImage(imageUrl: p.imageUrl),
                ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Colors.transparent, Colors.black.withValues(alpha: 0.68)],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 14,
                  right: 14,
                  child: GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.92),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(CupertinoIcons.xmark, size: 17, color: context.apple.inkPrimary),
                    ),
                  ),
                ),
                Positioned(
                  left: 20,
                  right: 20,
                  bottom: 16,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (p.badge != null)
                        Container(
                          margin: const EdgeInsets.only(bottom: 6),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.22),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            p.badge!,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      Text(
                        p.name,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Scrollable customization options
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
              children: [
                Text(
                  p.description,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.45,
                    color: context.apple.inkSecondary,
                  ),
                ),

                // Sizes
                if (p.variants.isNotEmpty) ...[
                  const SizedBox(height: 22),
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Choose Size',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, letterSpacing: -0.3),
                      ),
                      _PillBadge(label: 'Required', dark: true),
                    ],
                  ),
                  const SizedBox(height: 12),
                  GridView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 2.35,
                    ),
                    itemCount: p.variants.length,
                    itemBuilder: (_, idx) {
                      final v = p.variants[idx];
                      final active = selectedVariant?.id == v.id;
                      return GestureDetector(
                        onTap: () => setState(() => selectedVariant = v),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                          decoration: BoxDecoration(
                            color: active ? context.apple.subtle : context.apple.surface,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: active ? AppleColors.obsidian : context.apple.hairline,
                              width: active ? 1.5 : 1,
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                v.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                formatPkr(v.price),
                                style: TextStyle(
                                  fontSize: 12,
                                  color: context.apple.inkSecondary,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ],

                // Addon Groups (Crusts, Deal Flavors, Drinks, Toppings, Dips)
                for (final group in p.addonGroups) ...[
                  const SizedBox(height: 22),
                  Divider(height: 1, color: context.apple.hairline),
                  const SizedBox(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              group.name,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                letterSpacing: -0.3,
                              ),
                            ),
                            if (group.description.isNotEmpty)
                              Text(
                                group.description,
                                style: TextStyle(fontSize: 12, color: context.apple.inkSecondary),
                              ),
                          ],
                        ),
                      ),
                      _PillBadge(
                        label: group.isRequired ? 'Required' : 'Optional · max ${group.maxSelect}',
                        dark: group.isRequired,
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  ...group.options.map((opt) {
                    final checked = (selectedByGroup[group.id] ?? []).contains(opt.id);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _toggleOption(group, opt),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                          decoration: BoxDecoration(
                            color: checked ? context.apple.subtle : context.apple.surface,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: checked ? AppleColors.obsidian : context.apple.hairline,
                              width: checked ? 1.4 : 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                group.maxSelect == 1
                                    ? (checked
                                        ? CupertinoIcons.checkmark_circle_fill
                                        : CupertinoIcons.circle)
                                    : (checked
                                        ? CupertinoIcons.checkmark_square_fill
                                        : CupertinoIcons.square),
                                size: 20,
                                color: checked ? AppleColors.obsidian : context.apple.inkTertiary,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  opt.name,
                                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                                ),
                              ),
                              Text(
                                opt.priceDelta > 0 ? '+${formatPkr(opt.priceDelta)}' : 'Included',
                                style: TextStyle(
                                  fontSize: 13,
                                  color: context.apple.inkSecondary,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }),
                ],

                // Special kitchen notes
                const SizedBox(height: 20),
                const Text(
                  'Special Kitchen Instructions (Optional)',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: instructionsController,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    hintText: 'e.g. Less spicy, extra crispy, cut into 8 slices...',
                  ),
                ),
              ],
            ),
          ),

          // Sticky Glass Bottom CTA
          Container(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
            decoration: BoxDecoration(
              color: context.apple.surface,
              border: Border(top: BorderSide(color: context.apple.hairline)),
            ),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Container(
                    decoration: BoxDecoration(
                      color: context.apple.subtle,
                      borderRadius: BorderRadius.circular(30),
                    ),
                    padding: const EdgeInsets.all(4),
                    child: Row(
                      children: [
                        IconButton(
                          constraints: const BoxConstraints(minWidth: 34, minHeight: 34),
                          padding: EdgeInsets.zero,
                          onPressed: () => setState(() => quantity = quantity > 1 ? quantity - 1 : 1),
                          icon: const Icon(CupertinoIcons.minus, size: 16),
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          child: Text(
                            '$quantity',
                            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                          ),
                        ),
                        IconButton(
                          constraints: const BoxConstraints(minWidth: 34, minHeight: 34),
                          padding: EdgeInsets.zero,
                          onPressed: () => setState(() => quantity = quantity < 20 ? quantity + 1 : 20),
                          icon: const Icon(CupertinoIcons.plus, size: 16),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppleColors.obsidian,
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                      ),
                      onPressed: () {
                        Haptics.medium();
                        context.read<DfcProvider>().addToCart(
                              product: p,
                              variant: selectedVariant,
                              addons: _selectedAddons,
                              instructions: instructionsController.text,
                              quantity: quantity,
                            );
                        Navigator.pop(context);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            behavior: SnackBarBehavior.floating,
                            backgroundColor: AppleColors.obsidian,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            content: Text('${p.name} added to your bag'),
                            action: SnackBarAction(
                              label: 'View Bag',
                              textColor: Colors.white,
                              onPressed: () => context.read<DfcProvider>().setTab(1),
                            ),
                          ),
                        );
                      },
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Add to Bag'),
                          Text(formatPkr(lineTotal)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PillBadge extends StatelessWidget {
  final String label;
  final bool dark;

  const _PillBadge({required this.label, required this.dark});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: dark ? AppleColors.obsidian : context.apple.subtle,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: dark ? Colors.white : context.apple.inkSecondary,
        ),
      ),
    );
  }
}
